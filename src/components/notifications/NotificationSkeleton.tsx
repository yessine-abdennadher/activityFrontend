import React, { useEffect, useRef } from 'react';
import { StyleSheet, View, Animated } from 'react-native';
import { ThemeColors } from '../../theme/theme';
import { getPremiumCardShadow } from '../../utils/partnerTierTheme';

interface NotificationSkeletonProps {
  theme: ThemeColors;
  isDark: boolean;
}

export const NotificationSkeleton: React.FC<NotificationSkeletonProps> = ({
  theme,
  isDark,
}) => {
  const opacity = useRef(new Animated.Value(0.35)).current;

  useEffect(() => {
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 0.75,
          duration: 750,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.35,
          duration: 750,
          useNativeDriver: true,
        }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [opacity]);

  const blockColor = isDark ? 'rgba(255, 255, 255, 0.08)' : '#E2E8F0';
  const premiumShadow = getPremiumCardShadow(isDark);

  return (
    <View style={styles.container}>
      {[1, 2, 3].map((key) => (
        <View
          key={key}
          style={[
            styles.card,
            premiumShadow,
            {
              backgroundColor: theme.cardBg,
              borderColor: premiumShadow.borderColor || theme.cardBorder,
            },
          ]}
        >
          <View style={styles.topRow}>
            {/* Icône ronde placeholder */}
            <Animated.View
              style={[
                styles.iconPlaceholder,
                { backgroundColor: blockColor, opacity },
              ]}
            />

            <View style={styles.contentCol}>
              {/* Ligne méta placeholder */}
              <View style={styles.metaRow}>
                <Animated.View
                  style={[
                    styles.pillPlaceholder,
                    { backgroundColor: blockColor, opacity },
                  ]}
                />
                <Animated.View
                  style={[
                    styles.timePlaceholder,
                    { backgroundColor: blockColor, opacity },
                  ]}
                />
              </View>

              {/* Titre placeholder */}
              <Animated.View
                style={[
                  styles.titlePlaceholder,
                  { backgroundColor: blockColor, opacity },
                ]}
              />
            </View>
          </View>

          {/* Description placeholder */}
          <Animated.View
            style={[
              styles.descLine1,
              { backgroundColor: blockColor, opacity },
            ]}
          />
          <Animated.View
            style={[
              styles.descLine2,
              { backgroundColor: blockColor, opacity },
            ]}
          />
        </View>
      ))}
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    gap: 12,
    marginTop: 4,
  },
  card: {
    borderRadius: 18,
    padding: 14,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  iconPlaceholder: {
    width: 38,
    height: 38,
    borderRadius: 12,
  },
  contentCol: {
    flex: 1,
    gap: 6,
  },
  metaRow: {
    flexDirection: 'row',
    gap: 8,
  },
  pillPlaceholder: {
    width: 60,
    height: 14,
    borderRadius: 6,
  },
  timePlaceholder: {
    width: 45,
    height: 14,
    borderRadius: 6,
  },
  titlePlaceholder: {
    width: '75%',
    height: 16,
    borderRadius: 6,
  },
  descLine1: {
    width: '90%',
    height: 12,
    borderRadius: 5,
    marginTop: 12,
    marginLeft: 50,
  },
  descLine2: {
    width: '65%',
    height: 12,
    borderRadius: 5,
    marginTop: 6,
    marginLeft: 50,
  },
});
