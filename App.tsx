if (__DEV__) {
  require('./src/services/ReactotronConfig');
}

import React, { useEffect, useState, useMemo } from 'react';
import {
  Alert,
  BackHandler,
  Linking,
  Modal,
  StyleSheet,
  Text,
  View,
  ScrollView,
  Image,
  TouchableOpacity,
  TextInput,
  StatusBar,
  Switch,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaProvider, SafeAreaView } from 'react-native-safe-area-context';
import { ErrorBoundary } from './src/components/ui/ErrorBoundary';
import { Ionicons } from '@expo/vector-icons';
import { useFonts } from 'expo-font';
import {
  Outfit_400Regular,
  Outfit_500Medium,
  Outfit_600SemiBold,
  Outfit_700Bold,
  Outfit_800ExtraBold,
  Outfit_900Black,
} from '@expo-google-fonts/outfit';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
} from '@expo-google-fonts/inter';
import {
  NotoKufiArabic_400Regular,
  NotoKufiArabic_500Medium,
  NotoKufiArabic_600SemiBold,
  NotoKufiArabic_700Bold,
  NotoKufiArabic_800ExtraBold,
} from '@expo-google-fonts/noto-kufi-arabic';
import { AppPreferencesProvider, usePreferences } from './src/context/AppPreferencesContext';
import { LocationProvider } from './src/context/LocationContext';
import { ToastProvider } from './src/context/ToastContext';
import { NotificationProvider, useNotifications } from './src/context/NotificationContext';
import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import { queryClient, asyncStoragePersister } from './src/lib/queryClient';
import { OfflineBanner } from './src/components/ui/OfflineBanner';
import { useTranslation } from './src/hooks/useTranslation';
import { CompactActivityCard } from './src/components/home/CompactActivityCard';
import { FloatingTabBar } from './src/components/FloatingTabBar';
import { AnimatedGlowButton } from './src/components/ui/AnimatedGlowButton';
import { HomeScreenTab } from './src/screens/HomeScreenTab';
import { ExploreScreen } from './src/screens/ExploreScreen';
import { ProfileScreen } from './src/screens/ProfileScreen';
import { LogoutConfirmModal } from './src/components/ui/LogoutConfirmModal';
import ActivityDetailsScreen from './src/screens/ActivityDetailsScreen';
import { ChatbotScreenTab } from './src/screens/ChatbotScreenTab';
import { SplashScreen } from './src/screens/SplashScreen';
import { OnboardingScreen } from './src/screens/OnboardingScreen';
import { AuthScreen } from './src/screens/AuthScreen';
import { NotificationsScreen } from './src/screens/NotificationsScreen';
import { RecommendationFlowScreen, type RecommendationFilters } from './src/screens/RecommendationFlowScreen';
import { RecommendationResultsScreen } from './src/screens/RecommendationResultsScreen';
import { MapScreen } from './src/screens/MapScreen';
import { AdminDashboardScreen } from './src/screens/admin/AdminDashboardScreen';
import { PartnerDashboardScreen } from './src/screens/partner/PartnerDashboardScreen';
import { useActivities, useInfiniteActivities } from './src/hooks/useActivities';
import type { Activity, AuthUser } from './src/types';
import { logout as authLogout, restoreSession, fetchCurrentUserProfile, onSessionExpired } from './src/services/authService';
import { getUserFavorites, toggleActivityFavorite, localizeActivity, getActivityById } from './src/services/activityService';
import { activityActionService } from './src/services/activityActionService';
import type { ExploreFilterState } from './src/components/explore/exploreFilters';
import { trackSessionStart, trackScreenView } from './src/services/telemetryService';
import * as Notifications from 'expo-notifications';
import {
  registerForPushNotificationsAsync,
  scheduleLocalNotificationsAsync,
} from './src/services/pushNotificationService';
import { scheduleUserReengagementReminder } from './src/services/lifecycleNotificationsService';
import { Storage, STORAGE_KEYS } from './src/services/storage';

function MainContent({
  currentUser,
  onLogout,
  onUpdateUser,
  onOpenAuth,
  onReplayOnboarding,
}: {
  currentUser: AuthUser | null;
  onLogout: () => void;
  onUpdateUser: (user: AuthUser) => void;
  onOpenAuth?: () => void;
  onReplayOnboarding?: () => void;
}) {
  const { isDark, theme, toggleDarkMode, language, setLanguage } = usePreferences();
  const { t } = useTranslation();
  const {
    activities,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch: refetchActivities,
    isRefetching,
    isLoading: activitiesLoading,
  } = useInfiniteActivities();
  const { unreadCount } = useNotifications();
  const { width: windowWidth } = useWindowDimensions();

  // 2 cartes par rangée : calcul dynamique pour l'écran des favoris
  const favoriteCardWidth = useMemo(() => {
    if (windowWidth < 600) {
      return Math.floor((windowWidth - 40 - 12) / 2);
    }
    return Math.min(240, Math.floor((windowWidth - 52) / 2));
  }, [windowWidth]);

  const [activeTab, setActiveTab] = useState<'home' | 'explore' | 'chat' | 'favorites' | 'profile' | 'notifications'>('home');
  const [selectedCat, setSelectedCat] = useState('fun');
  const [mapVisible, setMapVisible] = useState(false);
  const [mapInitialFilters, setMapInitialFilters] = useState<{ city?: string; category?: string } | null>(null);
  const [exploreInitialFilters, setExploreInitialFilters] = useState<Partial<ExploreFilterState> | null>(null);
  const [favorites, setFavorites] = useState<string[]>([]);
  const [selectedActivity, setSelectedActivity] = useState<Activity | null>(null);
  const [selectedActivityTab, setSelectedActivityTab] = useState<'info' | 'offers' | 'menu' | 'reviews'>('info');
  const [recommendationScreen, setRecommendationScreen] = useState<'idle' | 'flow' | 'results'>('idle');
  const [recommendationFilters, setRecommendationFilters] = useState<RecommendationFilters>({});
  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [adminDashboardVisible, setAdminDashboardVisible] = useState(false);
  const [partnerDashboardVisible, setPartnerDashboardVisible] = useState(false);

  // Télémétrie : suivi de la session et des écrans visités
  useEffect(() => {
    trackSessionStart();
  }, []);

  // Notifications Push, alertes récurrentes et ré-engagement utilisateur J+5
  useEffect(() => {
    registerForPushNotificationsAsync().then(() => {
      scheduleLocalNotificationsAsync(language);
      scheduleUserReengagementReminder(language);
    });
  }, [language]);

  // Écoute des interactions tactiles sur les notifications push reçues (Deep-link & redirection directe)
  useEffect(() => {
    const subscription = Notifications.addNotificationResponseReceivedListener(async (response) => {
      const data = response?.notification?.request?.content?.data as Record<string, any> | undefined;
      if (!data) return;

      const targetActivityId = typeof data.activityId === 'string' ? data.activityId : null;
      if (targetActivityId) {
        let act = activities.find((a) => a.id === targetActivityId);
        if (!act) {
          try {
            act = (await getActivityById(targetActivityId)) || undefined;
          } catch {
            act = undefined;
          }
        }
        if (act) {
          setSelectedActivity(act);
          return;
        }
      }

      if (data.action === 'partner_dashboard' || data.type === 'partner_dashboard') {
        setPartnerDashboardVisible(true);
      } else if (data.action === 'admin_dashboard' || data.type === 'admin_dashboard') {
        setAdminDashboardVisible(true);
      } else if (data.action === 'explore') {
        setActiveTab('explore');
      } else {
        setActiveTab('notifications');
      }
    });

    return () => subscription.remove();
  }, [activities]);

  useEffect(() => {
    if (adminDashboardVisible) {
      trackScreenView('admin_dashboard');
    } else if (partnerDashboardVisible) {
      trackScreenView('partner_dashboard');
    } else if (selectedActivity) {
      trackScreenView('activity_details', { activityId: selectedActivity.id });
    } else if (recommendationScreen === 'flow') {
      trackScreenView('recommendation_flow');
    } else if (recommendationScreen === 'results') {
      trackScreenView('recommendation_results');
    } else if (mapVisible) {
      trackScreenView('interactive_map');
    } else {
      trackScreenView(`tab_${activeTab}`);
    }
  }, [activeTab, adminDashboardVisible, partnerDashboardVisible, selectedActivity, recommendationScreen, mapVisible]);

  // Gestion du bouton retour matériel Android pour une navigation fluide
  useEffect(() => {
    const onBackPress = () => {
      if (partnerDashboardVisible) {
        setPartnerDashboardVisible(false);
        return true;
      }
      if (adminDashboardVisible) {
        setAdminDashboardVisible(false);
        return true;
      }
      if (selectedActivity !== null) {
        setSelectedActivity(null);
        return true;
      }
      if (recommendationScreen !== 'idle') {
        setRecommendationScreen('idle');
        return true;
      }
      if (mapVisible) {
        setMapVisible(false);
        return true;
      }
      if (showLogoutModal) {
        setShowLogoutModal(false);
        return true;
      }
      if (activeTab !== 'home') {
        setActiveTab('home');
        return true;
      }
      return false;
    };

    const backSubscription = BackHandler.addEventListener('hardwareBackPress', onBackPress);
    return () => backSubscription.remove();
  }, [selectedActivity, recommendationScreen, mapVisible, showLogoutModal, activeTab]);

  // Transform all activities into the active language (FR, AR, EN)
  const localizedActivities = useMemo(() => {
    return activities.map((act) => localizeActivity(act, language as any));
  }, [activities, language]);

  // Charger les favoris réels de l'utilisateur depuis MongoDB
  useEffect(() => {
    let active = true;
    getUserFavorites()
      .then((favIds) => {
        if (active && Array.isArray(favIds)) {
          setFavorites(favIds);
        }
      })
      .catch((err) => {
        console.warn('[App] Erreur chargement favoris MongoDB:', err);
      });

    return () => {
      active = false;
    };
  }, [currentUser]);

  const handleLogout = () => {
    setShowLogoutModal(true);
  };

  const handleConfirmLogout = async () => {
    setShowLogoutModal(false);
    try {
      await authLogout();
    } catch (err) {
      console.warn('[App] Erreur déconnexion:', err);
    }
    setFavorites([]);
    onLogout();
  };

  const toggleFav = async (id: string) => {
    // 1. Mise à jour optimiste immédiate dans l'interface
    const isCurrentlyFav = favorites.includes(id);
    const updatedLocally = isCurrentlyFav
      ? favorites.filter((f) => f !== id)
      : [...favorites, id];
    setFavorites(updatedLocally);

    // 2. Synchronisation avec le backend MongoDB
    try {
      const res = await toggleActivityFavorite(id);
      if (res && res.favorites) {
        setFavorites(res.favorites);
      }
    } catch (err) {
      console.warn('[App] Synchronisation du favori avec MongoDB échouée, état local conservé:', err);
    }
  };

  if (recommendationScreen === 'flow') {
    return <RecommendationFlowScreen filters={recommendationFilters} onFiltersChange={setRecommendationFilters} onNavigate={(screen) => setRecommendationScreen(screen === 'recommendationResults' ? 'results' : 'idle')} />;
  }

  if (recommendationScreen === 'results') {
    return <RecommendationResultsScreen activities={localizedActivities as any} filters={recommendationFilters} favorites={favorites} onToggleFavorite={toggleFav} onSelectActivity={(activity) => { setSelectedActivity(activity as any); setRecommendationScreen('idle'); }} onNavigate={(screen) => setRecommendationScreen(screen === 'recommendationFlow' ? 'flow' : 'idle')} />;
  }

  if (mapVisible) {
    return (
      <MapScreen
        activities={localizedActivities as any}
        initialCategory={mapInitialFilters?.category}
        initialCity={mapInitialFilters?.city}
        onNavigate={() => {
          setMapVisible(false);
          setMapInitialFilters(null);
        }}
        onSelectActivity={(activity) => {
          setSelectedActivity(activity as any);
          setMapVisible(false);
          setMapInitialFilters(null);
        }}
      />
    );
  }

  if (adminDashboardVisible) {
    return (
      <AdminDashboardScreen
        currentUser={currentUser}
        onBack={() => setAdminDashboardVisible(false)}
        onUpdateUser={onUpdateUser}
      />
    );
  }

  if (partnerDashboardVisible) {
    return (
      <PartnerDashboardScreen
        currentUser={currentUser}
        onBack={async () => {
          setPartnerDashboardVisible(false);
          try {
            await queryClient.resetQueries({ queryKey: ['infinite-activities'] });
          } catch {}
          refetchActivities();
        }}
        onUpdateUser={onUpdateUser}
      />
    );
  }

  return (
    <SafeAreaView
      edges={
        selectedActivity || activeTab === 'home' || activeTab === 'profile'
          ? ['bottom', 'left', 'right']
          : undefined
      }
      style={[styles.container, { backgroundColor: theme.bg }]}
    >
      <StatusBar barStyle={isDark ? 'light-content' : 'dark-content'} />

      {selectedActivity ? (
        <ActivityDetailsScreen
          activity={selectedActivity as any}
          isFavorite={favorites.includes(selectedActivity.id)}
          currentUser={currentUser}
          initialTab={selectedActivityTab}
          onBack={() => {
            setSelectedActivity(null);
            setSelectedActivityTab('info');
          }}
          onToggleFavorite={toggleFav}
        />
      ) : <>

        {/* Screen 1: Home */}
        {activeTab === 'home' && (
          <HomeScreenTab
            activities={localizedActivities}
            selectedCat={selectedCat}
            onSelectCategory={setSelectedCat}
            favorites={favorites}
            onToggleFavorite={toggleFav}
            onSelectActivity={(act, opts) => {
              setSelectedActivityTab(opts?.initialTab || 'info');
              setSelectedActivity(act);
            }}
            onOpenRecommendations={() => setRecommendationScreen('flow')}
            onOpenNotifications={() => setActiveTab('notifications')}
            unreadCount={unreadCount}
            currentUser={currentUser}
            onOpenProfile={() => setActiveTab('profile')}
            onOpenChatbot={() => setActiveTab('chat')}
            onRefresh={refetchActivities}
            refreshing={isRefetching}
            isLoading={activitiesLoading || (activities.length === 0 && !isRefetching)}
          />
        )}

        {/* Screen 2: Explore */}
        {activeTab === 'explore' && (
          <ExploreScreen
            activities={localizedActivities}
            favorites={favorites}
            onToggleFavorite={toggleFav}
            onSelectActivity={(act) => setSelectedActivity(act)}
            onOpenMap={() => setMapVisible(true)}
            initialFilters={exploreInitialFilters}
            onLoadMore={() => fetchNextPage()}
            hasMore={Boolean(hasNextPage)}
            isLoadingMore={isFetchingNextPage}
            isLoading={activitiesLoading || (activities.length === 0 && !isRefetching)}
          />
        )}

        {/* Screen 3: Favorites - 2 cartes par rangée & scroll vertical */}
        {activeTab === 'favorites' && (
          <ScrollView contentContainerStyle={styles.scrollContent} showsVerticalScrollIndicator={false}>
            <View style={{ padding: 20 }}>
              <View style={{ flexDirection: language === 'ar' ? 'row-reverse' : 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 }}>
                <Text style={[styles.screenTitle, { color: theme.textMain }]}>{t('favoritesTitle')}</Text>
                {favorites.length > 0 && (
                  <View style={{ backgroundColor: `${theme.primary}18`, paddingHorizontal: 12, paddingVertical: 4, borderRadius: 12 }}>
                    <Text style={{ color: theme.primary, fontWeight: '800', fontSize: 13 }}>
                      {favorites.length} {t('favorites')}
                    </Text>
                  </View>
                )}
              </View>

              {favorites.length === 0 ? (
                <View style={{ alignItems: 'center', justifyContent: 'center', paddingVertical: 60, gap: 12 }}>
                  <Ionicons name="heart-dislike-outline" size={54} color={theme.textMuted} />
                  <Text style={{ color: theme.textMuted, fontSize: 15, fontWeight: '600', textAlign: 'center' }}>
                    {t('noFavorites')}
                  </Text>
                </View>
              ) : (
                <View style={{ flexDirection: language === 'ar' ? 'row-reverse' : 'row', flexWrap: 'wrap', justifyContent: 'space-between', rowGap: 14 }}>
                  {localizedActivities.filter((a) => favorites.includes(a.id)).map((act) => (
                    <CompactActivityCard
                      key={act.id}
                      activity={act as any}
                      theme={theme}
                      isFavorite={true}
                      width={favoriteCardWidth}
                      showDistance={true}
                      onPress={() => setSelectedActivity(act)}
                      onToggleFavorite={() => toggleFav(act.id)}
                    />
                  ))}
                </View>
              )}
            </View>
          </ScrollView>
        )}

        {/* Screen 3: KharjaBot IA Chat Tab */}
        {activeTab === 'chat' && (() => {
          const openActivityById = async (activityId: string) => {
            if (!activityId) return;
            const local = activities.find((a) => a.id === activityId);
            if (local) {
              setSelectedActivity(localizeActivity(local, language));
              return;
            }
            try {
              const fetched = await getActivityById(activityId);
              if (fetched) {
                setSelectedActivity(localizeActivity(fetched, language));
              }
            } catch (err) {
              console.warn('[App] Impossible de charger activité depuis le chatbot:', err);
            }
          };

          return (
            <ChatbotScreenTab
              onNavigateToHome={() => setActiveTab('home')}
              onSelectActivityId={(activityId) => {
                void openActivityById(activityId);
              }}
              favoriteIds={favorites}
              onToggleFavorite={toggleFav}
              onExecuteAction={(action) => {
                const params = (action.params || {}) as Record<string, any>;
                switch (action.actionType) {
                  case 'OPEN_INTERACTIVE_MAP':
                    setMapInitialFilters({
                      city: typeof params.city === 'string' ? params.city : undefined,
                      category: typeof params.category === 'string' ? params.category : undefined,
                    });
                    setMapVisible(true);
                    break;
                  case 'OPEN_ACTIVITY_DETAIL':
                    void openActivityById(String(params.activityId || ''));
                    break;
                  case 'OPEN_PARTNER_DASHBOARD':
                    if (currentUser?.role === 'partner') {
                      setPartnerDashboardVisible(true);
                    } else {
                      setActiveTab('profile');
                    }
                    break;
                  case 'OPEN_FILTERS_MODAL':
                    setExploreInitialFilters({
                      query: typeof params.city === 'string' ? params.city : '',
                      category: typeof params.category === 'string' ? params.category : '',
                      budget: typeof params.budgetLevel === 'string' ? params.budgetLevel : '',
                    });
                    setActiveTab('explore');
                    break;
                  case 'OPEN_RECOMMENDATION_FLOW':
                    setRecommendationScreen('flow');
                    break;
                  case 'OPEN_AUTH':
                    if (onOpenAuth) onOpenAuth();
                    else onLogout();
                    break;
                  case 'CALL_PHONE':
                    if (params.phone) {
                      void activityActionService.callVenue(String(params.phone), String(params.name || 'Téléphone'));
                    }
                    break;
                  case 'OPEN_WHATSAPP':
                    if (params.whatsapp || params.phone) {
                      void activityActionService.openWhatsAppBooking({
                        whatsapp: params.whatsapp ? String(params.whatsapp) : undefined,
                        phone: params.phone ? String(params.phone) : undefined,
                        activityName: params.name ? String(params.name) : undefined,
                        customMessage: params.message ? String(params.message) : undefined,
                      });
                    }
                    break;
                  case 'OPEN_MAPS':
                    if (params.latitude && params.longitude) {
                      void activityActionService.openMapNavigation({
                        latitude: Number(params.latitude),
                        longitude: Number(params.longitude),
                        label: params.name ? String(params.name) : undefined,
                      });
                    } else if (typeof params.url === 'string' && /^https?:\/\//i.test(params.url.trim())) {
                      void Linking.openURL(params.url.trim());
                    }
                    break;
                  case 'OPEN_URL':
                    if (typeof params.url === 'string' && /^https?:\/\//i.test(params.url.trim())) {
                      void Linking.openURL(params.url.trim());
                    }
                    break;
                  case 'OPEN_TAB': {
                    const tab = String(params.tab || 'explore');
                    if (tab === 'map') {
                      setMapVisible(true);
                    } else if (tab === 'partner') {
                      if (currentUser?.role === 'partner') setPartnerDashboardVisible(true);
                      else setActiveTab('profile');
                    } else if (
                      tab === 'favorites' ||
                      tab === 'profile' ||
                      tab === 'explore' ||
                      tab === 'home' ||
                      tab === 'notifications'
                    ) {
                      setActiveTab(tab);
                    } else {
                      setActiveTab('explore');
                    }
                    break;
                  }
                  default:
                    setActiveTab('home');
                }
              }}
            />
          );
        })()}

        {/* Screen 4: Notifications Screen */}
        {activeTab === 'notifications' && (
          <NotificationsScreen
            currentUser={currentUser}
            activities={localizedActivities as any}
            onSelectActivity={(act) => setSelectedActivity(act)}
            onOpenPartnerDashboard={() => setPartnerDashboardVisible(true)}
            onOpenAdminDashboard={() => setAdminDashboardVisible(true)}
          />
        )}

        {/* Screen 5: Profile & Parameters Screen */}
        {activeTab === 'profile' && (
          <ProfileScreen
            currentUser={currentUser}
            favoritesCount={favorites.length}
            onUpdateUser={onUpdateUser}
            onLogout={handleLogout}
            onReplayOnboarding={onReplayOnboarding}
            onOpenNotifications={() => setActiveTab('notifications')}
            onOpenAdminDashboard={() => setAdminDashboardVisible(true)}
            onOpenPartnerDashboard={() => setPartnerDashboardVisible(true)}
          />
        )}

        {/* FLOATING BOTTOM TAB BAR (Masquée dans le Chatbot pour immersion totale et ergonomie clavier optimale) */}
        {activeTab !== 'chat' && (
          <FloatingTabBar activeTab={activeTab} theme={theme} onTabChange={setActiveTab} notificationsCount={unreadCount} />
        )}
      </>}

      {/* Modal de confirmation de déconnexion moderne & multi-plateforme */}
      <LogoutConfirmModal
        visible={showLogoutModal}
        onClose={() => setShowLogoutModal(false)}
        onConfirm={handleConfirmLogout}
      />
    </SafeAreaView>
  );
}

export default function App() {
  const [currentUser, setCurrentUser] = useState<AuthUser | null>(null);

  // Chargement officiel des polices Brand Book (Outfit, Inter & Noto Kufi Arabic)
  const [fontsLoaded] = useFonts({
    Outfit_400Regular,
    Outfit_500Medium,
    Outfit_600SemiBold,
    Outfit_700Bold,
    Outfit_800ExtraBold,
    Outfit_900Black,
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    NotoKufiArabic_400Regular,
    NotoKufiArabic_500Medium,
    NotoKufiArabic_600SemiBold,
    NotoKufiArabic_700Bold,
    NotoKufiArabic_800ExtraBold,
  });

  // Restauration automatique de la session persistée (token + profil) au démarrage
  useEffect(() => {
    let active = true;
    restoreSession()
      .then(async (savedUser) => {
        if (active && savedUser) {
          console.log(`[App] 🔑 Session restaurée automatiquement pour: ${savedUser.name} (${savedUser.email})`);
          setCurrentUser(savedUser);

          // Rafraîchir en arrière-plan avec les dernières données serveur (tier partenaire, rôle, etc.)
          try {
            const freshUser = await fetchCurrentUserProfile();
            if (active && freshUser) {
              setCurrentUser(freshUser);
            }
          } catch {
            // Mode hors-ligne ou réseau lent
          }
        }
      })
      .catch((err) => {
        console.warn('[App] Erreur restauration session persistée:', err);
      });

    // Écoute des expirations de session HTTP (401 non rafraîchissable) pour déconnexion automatique sécurisée
    const unsubscribeSession = onSessionExpired(() => {
      console.warn('[App] Session expirée ou invalide côté serveur. Déconnexion automatique...');
      handleLogout();
    });

    return () => {
      active = false;
      unsubscribeSession();
    };
  }, []);

  const handleLogout = () => {
    authLogout();
    setCurrentUser(null);
  };

  return (
    <ErrorBoundary>
      <SafeAreaProvider>
        <PersistQueryClientProvider
          client={queryClient}
          persistOptions={{ persister: asyncStoragePersister }}
        >
          <AppPreferencesProvider>
            <LocationProvider>
              <ToastProvider>
                <NotificationProvider>
                  <OfflineBanner />
                  <IntroGate currentUser={currentUser} onAuthSuccess={setCurrentUser} onLogout={handleLogout} />
                </NotificationProvider>
              </ToastProvider>
            </LocationProvider>
          </AppPreferencesProvider>
        </PersistQueryClientProvider>
      </SafeAreaProvider>
    </ErrorBoundary>
  );
}

function IntroGate({
  currentUser,
  onAuthSuccess,
  onLogout,
}: {
  currentUser: AuthUser | null;
  onAuthSuccess: (u: AuthUser) => void;
  onLogout: () => void;
}) {
  const [screen, setScreen] = useState<'checking' | 'splash' | 'onboarding' | 'auth' | 'app'>('checking');
  const [userOnboardingStatus, setUserOnboardingStatus] = useState<'checking' | 'pending' | 'done'>('checking');

  useEffect(() => {
    let mounted = true;
    Storage.getItem(STORAGE_KEYS.INTRO_COMPLETED)
      .then((completed) => {
        if (mounted) setScreen(completed === 'true' ? 'auth' : 'splash');
      })
      .catch(() => {
        // Si le stockage est momentanément indisponible, permettre quand même
        // à l'utilisateur de découvrir l'application.
        if (mounted) setScreen('splash');
      });
    return () => { mounted = false; };
  }, []);

  useEffect(() => {
    let mounted = true;
    if (!currentUser?.id) {
      setUserOnboardingStatus('done');
      return;
    }
    setUserOnboardingStatus('checking');
    const key = `${STORAGE_KEYS.INTRO_COMPLETED}:${currentUser.id}`;
    Storage.getItem(key)
      .then((seen) => {
        if (mounted) setUserOnboardingStatus(seen === 'true' ? 'done' : 'pending');
      })
      .catch(() => {
        if (mounted) setUserOnboardingStatus('done');
      });
    return () => { mounted = false; };
  }, [currentUser?.id]);

  const finishIntro = async () => {
    try {
      await Storage.setItem(STORAGE_KEYS.INTRO_COMPLETED, 'true');
    } finally {
      setScreen('auth');
    }
  };

  const finishUserOnboarding = async () => {
    if (currentUser?.id) {
      try {
        await Storage.setItem(`${STORAGE_KEYS.INTRO_COMPLETED}:${currentUser.id}`, 'true');
      } catch {
        // Ne pas bloquer l'accès à l'app si le stockage échoue
      }
    }
    setUserOnboardingStatus('done');
  };

  // Si l'utilisateur est connecté, afficher l'onboarding une seule fois pour chaque compte
  if (currentUser) {
    if (userOnboardingStatus === 'checking') return null;
    if (userOnboardingStatus === 'pending') {
      return (
        <OnboardingScreen
          onNavigate={() => { void finishUserOnboarding(); }}
        />
      );
    }
    return (
      <MainContent
        currentUser={currentUser}
        onUpdateUser={onAuthSuccess}
        onOpenAuth={() => setScreen('auth')}
        onReplayOnboarding={() => setUserOnboardingStatus('pending')}
        onLogout={() => {
          onLogout();
          setScreen('auth');
        }}
      />
    );
  }

  if (screen === 'checking') return null;

  // Si l'utilisateur n'est pas connecté, afficher splash ou onboarding lors du premier lancement
  if (screen === 'splash') {
    return (
      <SplashScreen
        onNavigate={(next: string) =>
          setScreen(next === 'onboarding' ? 'onboarding' : 'auth')
        }
      />
    );
  }

  if (screen === 'onboarding') {
    return (
      <OnboardingScreen
        onNavigate={() => { void finishIntro(); }}
      />
    );
  }

  return (
    <AuthScreen
      onSuccess={(user) => {
        onAuthSuccess(user);
        setScreen('app');
      }}
    />
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    position: 'relative',
  },
  scrollContent: {
    paddingBottom: 120,
  },
  screenTitle: {
    fontSize: 26,
    fontWeight: '900',
  },
  headerCard: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 28,
    borderBottomLeftRadius: 36,
    borderBottomRightRadius: 36,
  },
  headerTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  avatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 2,
    borderColor: '#FFFFFF',
  },
  headerIcons: {
    flexDirection: 'row',
    gap: 10,
  },
  iconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    alignItems: 'center',
    justifyContent: 'center',
  },
  unreadDot: {
    position: 'absolute',
    top: 8,
    right: 8,
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  headerTextContainer: {
    alignItems: 'flex-end',
    marginBottom: 18,
  },
  headerTitle: {
    fontSize: 26,
    fontWeight: '900',
    color: '#FFFFFF',
    marginBottom: 4,
  },
  headerSub: {
    fontSize: 13,
    color: 'rgba(255,255,255,0.9)',
    fontWeight: '500',
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    borderRadius: 999,
    paddingHorizontal: 16,
    paddingVertical: 10,
  },
  searchInput: {
    flex: 1,
    fontSize: 14,
    fontWeight: '600',
    textAlign: 'right',
  },
  recommendationCta: {
    minHeight: 76,
    borderRadius: 22,
    marginTop: 16,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  recommendationCtaTitle: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: '900',
  },
  recommendationCtaText: {
    color: '#FCE7F3',
    fontSize: 12,
    marginTop: 3,
  },
  exploreFilters: {
    gap: 8,
    paddingTop: 14,
  },
  exploreFilter: {
    minHeight: 44,
    borderWidth: 1,
    borderRadius: 22,
    paddingHorizontal: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  mapExploreButton: {
    minHeight: 48,
    borderWidth: 1,
    borderRadius: 24,
    marginTop: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  sectionContainer: {
    paddingHorizontal: 20,
    marginTop: 24,
  },
  sectionHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 14,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: '800',
  },
  seeAll: {
    fontSize: 13,
    fontWeight: '800',
  },
  locationSub: {
    fontSize: 13,
    fontWeight: '600',
  },
  catList: {
    gap: 10,
  },
  catChip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  catText: {
    fontSize: 14,
    fontWeight: '800',
  },
  notifCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 14,
    padding: 16,
    borderRadius: 20,
  },
  notifIconBox: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  notifTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  unreadBadge: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#EF4444',
  },
  adminCtaCard: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1.5,
    marginBottom: 4,
  },
  adminCtaLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  adminCtaIconBox: {
    width: 44,
    height: 44,
    borderRadius: 14,
    backgroundColor: '#E0E7FF',
    alignItems: 'center',
    justifyContent: 'center',
  },
  adminCtaTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  adminPill: {
    backgroundColor: '#DC2626',
    paddingHorizontal: 6,
    paddingVertical: 1,
    borderRadius: 6,
  },
  adminPillText: {
    color: '#FFFFFF',
    fontSize: 9,
    fontWeight: '800',
  },
  adminCtaSub: {
    fontSize: 12,
    fontWeight: '600',
    marginTop: 2,
  },
  settingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    padding: 16,
    borderRadius: 20,
    borderWidth: 1,
  },
  settingText: {
    fontSize: 15,
    fontWeight: '700',
  },
  languageChip: {
    minWidth: 44,
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 12,
    paddingHorizontal: 8,
  },
});
