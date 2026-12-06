import React, { useState, useEffect } from 'react';
import {
  StyleSheet,
  View,
  Text,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { ScrollableModal } from '../ui/ScrollableModal';
import { usePreferences } from '../../context/AppPreferencesContext';
import { updateUserProfile, changeUserPassword } from '../../services/authService';
import type { AuthUser } from '../../types';

const TUNISIAN_CITIES = [
  'Sfax',
  'Tunis',
  'Sousse',
  'Hammamet',
  'Nabeul',
  'Monastir',
  'Mahdia',
  'Djerba',
  'Bizerte',
  'Gabès',
  'Kairouan',
  'Ariana',
  'La Marsa',
];

interface EditProfileModalProps {
  visible: boolean;
  user: AuthUser | null;
  initialTab?: 'info' | 'password';
  onClose: () => void;
  onUpdated: (user: AuthUser) => void;
}

export const EditProfileModal: React.FC<EditProfileModalProps> = ({
  visible,
  user,
  initialTab = 'info',
  onClose,
  onUpdated,
}) => {
  const { theme, isDark } = usePreferences();
  const [activeTab, setActiveTab] = useState<'info' | 'password'>(initialTab);

  // Informations
  const [name, setName] = useState('');
  const [city, setCity] = useState('Sfax');
  const [bio, setBio] = useState('');
  const [establishmentName, setEstablishmentName] = useState('');
  const [savingInfo, setSavingInfo] = useState(false);

  // Mot de passe
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showCurrent, setShowCurrent] = useState(false);
  const [showNew, setShowNew] = useState(false);
  const [savingPassword, setSavingPassword] = useState(false);

  useEffect(() => {
    if (visible && user) {
      setActiveTab(initialTab);
      setName(user.name || '');
      setCity(user.city || 'Sfax');
      setBio(user.bio || '');
      setEstablishmentName(user.establishmentName || '');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    }
  }, [visible, user, initialTab]);

  const handleSaveInfo = async () => {
    if (!name.trim() || name.trim().length < 2) {
      Alert.alert('Nom requis', 'Veuillez saisir votre nom complet (min. 2 caractères).');
      return;
    }

    setSavingInfo(true);
    try {
      const updated = await updateUserProfile({
        name: name.trim(),
        city: city.trim(),
        bio: bio.trim(),
        ...(user?.role === 'partner' ? { establishmentName: establishmentName.trim() } : {}),
      });
      onUpdated(updated);
      Alert.alert('Profil mis à jour', 'Vos informations ont été enregistrées.');
      onClose();
    } catch (err: any) {
      Alert.alert('Erreur', err.message || 'Impossible de mettre à jour le profil.');
    } finally {
      setSavingInfo(false);
    }
  };

  const handleChangePassword = async () => {
    if (newPassword.length < 12) {
      Alert.alert('Mot de passe trop court', 'Le nouveau mot de passe doit contenir au moins 12 caractères.');
      return;
    }
    if (newPassword !== confirmPassword) {
      Alert.alert('Confirmation invalide', 'Les deux nouveaux mots de passe ne correspondent pas.');
      return;
    }

    setSavingPassword(true);
    try {
      const res = await changeUserPassword(currentPassword, newPassword);
      Alert.alert('Succès', res.message);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onClose();
    } catch (err: any) {
      Alert.alert('Erreur', err.message || 'Impossible de modifier le mot de passe.');
    } finally {
      setSavingPassword(false);
    }
  };

  return (
    <ScrollableModal
      visible={visible}
      onClose={onClose}
      title="Mon Compte & Sécurité"
      subtitle="Modifiez vos informations personnelles ou votre mot de passe"
      height="86%"
      theme={theme}
      contentContainerStyle={styles.container}
    >
      {/* Sélecteur d'onglets */}
      <View style={[styles.tabsBar, { backgroundColor: isDark ? '#1E293B' : '#F1F5F9' }]}>
        <TouchableOpacity
          style={[
            styles.tabBtn,
            activeTab === 'info' && [styles.tabBtnActive, { backgroundColor: theme.cardBg }],
          ]}
          onPress={() => setActiveTab('info')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="person-outline"
            size={15}
            color={activeTab === 'info' ? theme.primary : theme.textMuted}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'info' ? theme.textMain : theme.textMuted },
            ]}
          >
            Informations
          </Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[
            styles.tabBtn,
            activeTab === 'password' && [styles.tabBtnActive, { backgroundColor: theme.cardBg }],
          ]}
          onPress={() => setActiveTab('password')}
          activeOpacity={0.8}
        >
          <Ionicons
            name="lock-closed-outline"
            size={15}
            color={activeTab === 'password' ? theme.primary : theme.textMuted}
          />
          <Text
            style={[
              styles.tabText,
              { color: activeTab === 'password' ? theme.textMain : theme.textMuted },
            ]}
          >
            Mot de passe
          </Text>
        </TouchableOpacity>
      </View>

      {activeTab === 'info' ? (
        <View style={styles.formContent}>
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Nom complet</Text>
            <TextInput
              style={[
                styles.input,
                { backgroundColor: isDark ? '#1E293B' : '#FFFFFF', borderColor: theme.cardBorder, color: theme.textMain },
              ]}
              value={name}
              onChangeText={setName}
              placeholder="Votre nom complet"
              placeholderTextColor={theme.textMuted}
            />
          </View>

          {user?.role === 'partner' && (
            <View style={styles.fieldGroup}>
              <Text style={[styles.label, { color: theme.textMuted }]}>Nom commercial</Text>
              <TextInput
                style={[
                  styles.input,
                  { backgroundColor: isDark ? '#1E293B' : '#FFFFFF', borderColor: theme.cardBorder, color: theme.textMain },
                ]}
                value={establishmentName}
                onChangeText={setEstablishmentName}
                placeholder="Nom de votre établissement"
                placeholderTextColor={theme.textMuted}
              />
            </View>
          )}

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Ville préférée</Text>
            <View style={styles.citiesRow}>
              {TUNISIAN_CITIES.map((c) => {
                const selected = city === c;
                return (
                  <TouchableOpacity
                    key={c}
                    style={[
                      styles.cityChip,
                      {
                        backgroundColor: selected ? theme.primary : isDark ? '#1E293B' : '#F8FAFC',
                        borderColor: selected ? theme.primary : theme.cardBorder,
                      },
                    ]}
                    onPress={() => setCity(c)}
                  >
                    <Text style={{ fontSize: 12, fontWeight: '700', color: selected ? '#FFFFFF' : theme.textMain }}>
                      {c}
                    </Text>
                  </TouchableOpacity>
                );
              })}
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Bio / Présentation</Text>
            <TextInput
              style={[
                styles.input,
                styles.textArea,
                { backgroundColor: isDark ? '#1E293B' : '#FFFFFF', borderColor: theme.cardBorder, color: theme.textMain },
              ]}
              value={bio}
              onChangeText={setBio}
              placeholder="Quelques mots sur vous..."
              placeholderTextColor={theme.textMuted}
              multiline
              maxLength={300}
            />
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: theme.primary }]}
            onPress={handleSaveInfo}
            disabled={savingInfo}
            activeOpacity={0.85}
          >
            {savingInfo ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Ionicons name="checkmark-circle" size={18} color="#FFFFFF" />
                <Text style={styles.saveBtnText}>Enregistrer le profil</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      ) : (
        <View style={styles.formContent}>
          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Mot de passe actuel</Text>
            <View style={[styles.passwordRow, { backgroundColor: isDark ? '#1E293B' : '#FFFFFF', borderColor: theme.cardBorder }]}>
              <TextInput
                style={[styles.passwordInput, { color: theme.textMain }]}
                value={currentPassword}
                onChangeText={setCurrentPassword}
                placeholder="Mot de passe actuel"
                placeholderTextColor={theme.textMuted}
                secureTextEntry={!showCurrent}
              />
              <TouchableOpacity onPress={() => setShowCurrent((v) => !v)} style={{ padding: 8 }}>
                <Ionicons name={showCurrent ? 'eye-off-outline' : 'eye-outline'} size={18} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Nouveau mot de passe (min. 12 caractères)</Text>
            <View style={[styles.passwordRow, { backgroundColor: isDark ? '#1E293B' : '#FFFFFF', borderColor: theme.cardBorder }]}>
              <TextInput
                style={[styles.passwordInput, { color: theme.textMain }]}
                value={newPassword}
                onChangeText={setNewPassword}
                placeholder="Minimum 12 caractères"
                placeholderTextColor={theme.textMuted}
                secureTextEntry={!showNew}
              />
              <TouchableOpacity onPress={() => setShowNew((v) => !v)} style={{ padding: 8 }}>
                <Ionicons name={showNew ? 'eye-off-outline' : 'eye-outline'} size={18} color={theme.textMuted} />
              </TouchableOpacity>
            </View>
          </View>

          <View style={styles.fieldGroup}>
            <Text style={[styles.label, { color: theme.textMuted }]}>Confirmer le nouveau mot de passe</Text>
            <View style={[styles.passwordRow, { backgroundColor: isDark ? '#1E293B' : '#FFFFFF', borderColor: theme.cardBorder }]}>
              <TextInput
                style={[styles.passwordInput, { color: theme.textMain }]}
                value={confirmPassword}
                onChangeText={setConfirmPassword}
                placeholder="Répétez le nouveau mot de passe"
                placeholderTextColor={theme.textMuted}
                secureTextEntry={!showNew}
              />
            </View>
          </View>

          <TouchableOpacity
            style={[styles.saveBtn, { backgroundColor: '#4F46E5' }]}
            onPress={handleChangePassword}
            disabled={savingPassword}
            activeOpacity={0.85}
          >
            {savingPassword ? (
              <ActivityIndicator color="#FFFFFF" size="small" />
            ) : (
              <>
                <Ionicons name="shield-checkmark" size={18} color="#FFFFFF" />
                <Text style={styles.saveBtnText}>Mettre à jour le mot de passe</Text>
              </>
            )}
          </TouchableOpacity>
        </View>
      )}
    </ScrollableModal>
  );
};

const styles = StyleSheet.create({
  container: {
    padding: 16,
    paddingBottom: 28,
  },
  tabsBar: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: 12,
    marginBottom: 16,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 10,
    borderRadius: 10,
  },
  tabBtnActive: {
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.08,
    shadowRadius: 3,
    elevation: 2,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
  },
  formContent: {
    gap: 14,
  },
  fieldGroup: {
    gap: 6,
  },
  label: {
    fontSize: 12,
    fontWeight: '700',
  },
  input: {
    borderWidth: 1,
    borderRadius: 12,
    paddingHorizontal: 14,
    paddingVertical: 11,
    fontSize: 14,
  },
  textArea: {
    minHeight: 82,
    textAlignVertical: 'top',
  },
  citiesRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  cityChip: {
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: 999,
    borderWidth: 1,
  },
  passwordRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    borderRadius: 12,
    paddingLeft: 14,
    paddingRight: 6,
  },
  passwordInput: {
    flex: 1,
    paddingVertical: 11,
    fontSize: 14,
  },
  saveBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    paddingVertical: 14,
    borderRadius: 14,
    marginTop: 6,
  },
  saveBtnText: {
    color: '#FFFFFF',
    fontSize: 14,
    fontWeight: '800',
  },
});
