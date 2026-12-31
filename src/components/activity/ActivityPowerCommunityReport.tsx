import React, { useMemo } from 'react';
import { View, Text, TouchableOpacity, StyleSheet, ActivityIndicator } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { PowerCommunityReports } from '../../types';
import { powerReportService } from '../../services/powerReportService';
import { WIN_COLORS } from '../../theme/colors';
import { useTranslation } from '../../hooks/useTranslation';
import type { ThemeColors } from '../../theme/theme';

interface ActivityPowerCommunityReportProps {
  powerReports?: PowerCommunityReports;
  partnerPowerBackupMode?: boolean;
  livePowerStatus?: 'on' | 'off' | null;
  effectiveSource?: 'partner' | 'community' | 'community_override' | null;
  contestedBy?: number;
  overrideCount?: number;
  areaOutage?: { active: boolean; nearbyCount: number; radiusMeters: number };
  hasPowerBackup?: boolean;
  isDark: boolean;
  language: string;
  isLoggedIn: boolean;
  theme?: ThemeColors;
  onVote: (hasPower: boolean) => void;
  votingLoading?: boolean;
}

export const ActivityPowerCommunityReport: React.FC<ActivityPowerCommunityReportProps> = ({
  powerReports,
  partnerPowerBackupMode,
  livePowerStatus = null,
  effectiveSource = null,
  contestedBy = 0,
  overrideCount = 0,
  areaOutage,
  hasPowerBackup = false,
  isDark,
  language,
  theme,
  onVote,
  votingLoading = false,
}) => {
  const { t } = useTranslation();
  const isArabic = language === 'ar';
  const yesVotes = powerReports?.yesVotes || 0;
  const noVotes = powerReports?.noVotes || 0;
  const totalVotes = yesVotes + noVotes;
  const userVote = powerReports?.userVote;

  const statusInfo = useMemo(
    () =>
      powerReportService.calculateStatusInfo(
        powerReports,
        partnerPowerBackupMode,
        isDark,
        language
      ),
    [powerReports, partnerPowerBackupMode, isDark, language]
  );

  const lastUpdatedText = useMemo(
    () => powerReportService.formatLastReportTime(powerReports?.lastReportAt, language),
    [powerReports?.lastReportAt, language]
  );

  const isPowerOff =
    livePowerStatus === 'off' ? true : livePowerStatus === 'on' ? false : statusInfo.type === 'off';

  const yesPercent = totalVotes > 0 ? Math.round((yesVotes / totalVotes) * 100) : 0;
  const noPercent = totalVotes > 0 ? 100 - yesPercent : 0;

  const iconHaloBg = isPowerOff
    ? isDark
      ? 'rgba(239, 68, 68, 0.20)'
      : 'rgba(239, 68, 68, 0.12)'
    : isDark
    ? 'rgba(245, 158, 11, 0.22)'
    : 'rgba(245, 158, 11, 0.14)';

  const iconRingColor = isPowerOff
    ? 'rgba(239, 68, 68, 0.32)'
    : 'rgba(245, 158, 11, 0.36)';

  const iconColor = isPowerOff ? WIN_COLORS.danger : '#F59E0B';
  const badgeBg = isDark ? WIN_COLORS.darkSurface : WIN_COLORS.slate100;
  const textMain = theme?.textMain || (isDark ? WIN_COLORS.white : WIN_COLORS.slate900);
  const textMuted = theme?.textMuted || (isDark ? WIN_COLORS.slate300 : WIN_COLORS.slate500);

  return (
    <View
      style={[
        styles.container,
        {
          backgroundColor: theme?.cardBg || (isDark ? WIN_COLORS.darkCard : WIN_COLORS.white),
          borderColor: isPowerOff
            ? isDark
              ? 'rgba(239, 68, 68, 0.45)'
              : 'rgba(239, 68, 68, 0.28)'
            : theme?.cardBorder || (isDark ? WIN_COLORS.darkBorder : WIN_COLORS.slate200),
        },
      ]}
    >
      {/* En-tête : Icône lumineuse vectorielle + statut + horodatage */}
      <View style={[styles.headerRow, isArabic && styles.rowReverse]}>
        <View style={[styles.headerLeft, isArabic && styles.rowReverse]}>
          <View style={[styles.iconOuterHalo, { backgroundColor: iconHaloBg, borderColor: iconRingColor }]}>
            <View style={[styles.iconInnerCore, { backgroundColor: isPowerOff ? WIN_COLORS.danger : '#F59E0B' }]}>
              <Ionicons
                name={isPowerOff ? 'flash-off' : 'bulb'}
                size={18}
                color={WIN_COLORS.white}
              />
            </View>
          </View>

          <View style={styles.titleBlock}>
            <View style={[styles.titleLine, isArabic && styles.rowReverse]}>
              <Text style={[styles.statusTitle, { color: textMain }]} numberOfLines={1}>
                {effectiveSource === 'community_override' && livePowerStatus === 'on'
                  ? t('powerOverrideTitleOn').replace('{{count}}', String(overrideCount || 2))
                  : effectiveSource === 'community_override' && livePowerStatus === 'off'
                  ? t('powerOverrideTitleOff').replace('{{count}}', String(overrideCount || 2))
                  : livePowerStatus === 'off'
                  ? isArabic
                    ? 'انقطاع كهرباء مؤكد'
                    : 'Coupure confirmée'
                  : livePowerStatus === 'on'
                  ? isArabic
                    ? 'الكهرباء متوفرة'
                    : 'Courant disponible'
                  : statusInfo.title}
              </Text>
              {livePowerStatus ? (
                <View style={[styles.confirmedPill, { backgroundColor: isPowerOff ? 'rgba(239, 68, 68, 0.12)' : 'rgba(16, 185, 129, 0.12)' }]}>
                  <Text style={[styles.confirmedPillText, { color: isPowerOff ? WIN_COLORS.danger : WIN_COLORS.success }]}>
                    {isArabic ? 'مؤكد' : 'WIN LIVE'}
                  </Text>
                </View>
              ) : null}
            </View>
            <Text style={[styles.statusSubtitle, { color: textMuted }]} numberOfLines={2}>
              {contestedBy > 0 && livePowerStatus === 'off'
                ? t('powerContestedHintOn').replace('{{count}}', String(contestedBy))
                : contestedBy > 0 && livePowerStatus === 'on'
                ? t('powerContestedHintOff').replace('{{count}}', String(contestedBy))
                : statusInfo.subtitle}
            </Text>
          </View>
        </View>

        <View style={[styles.lastUpdateBadge, { backgroundColor: badgeBg }]}>
          <Ionicons name="time-outline" size={12} color={iconColor} />
          <Text style={[styles.lastUpdateText, { color: textMuted }]}>
            {lastUpdatedText}
          </Text>
        </View>
      </View>

      {/* Avertissement discret de coupure secteur (rayon 500 m) */}
      {areaOutage?.active && livePowerStatus !== 'on' && (
        <View
          style={{
            flexDirection: isArabic ? 'row-reverse' : 'row',
            alignItems: 'center',
            gap: 8,
            paddingHorizontal: 12,
            paddingVertical: 10,
            borderRadius: 12,
            backgroundColor: hasPowerBackup
              ? isDark
                ? 'rgba(16, 185, 129, 0.14)'
                : 'rgba(16, 185, 129, 0.10)'
              : isDark
              ? 'rgba(245, 158, 11, 0.14)'
              : 'rgba(245, 158, 11, 0.10)',
            borderWidth: 1,
            borderColor: hasPowerBackup
              ? 'rgba(16, 185, 129, 0.30)'
              : 'rgba(245, 158, 11, 0.32)',
          }}
        >
          <Ionicons
            name={hasPowerBackup ? 'shield-checkmark-outline' : 'warning-outline'}
            size={16}
            color={hasPowerBackup ? WIN_COLORS.success : '#D97706'}
          />
          <Text
            style={{
              flex: 1,
              fontSize: 12,
              fontWeight: '600',
              lineHeight: 17,
              color: hasPowerBackup
                ? isDark
                  ? '#A7F3D0'
                  : '#065F46'
                : isDark
                ? '#FDE68A'
                : '#92400E',
              textAlign: isArabic ? 'right' : 'left',
            }}
          >
            {t(hasPowerBackup ? 'powerAreaOutageWithBackup' : 'powerAreaOutageWarning')
              .replace('{{count}}', String(areaOutage.nearbyCount))
              .replace('{{radius}}', String(areaOutage.radiusMeters))}
          </Text>
        </View>
      )}

      {/* Barre de proportion des votes */}
      {totalVotes > 0 && (
        <View style={styles.progressSection}>
          <View style={[styles.progressTrack, { backgroundColor: isDark ? '#1E293B' : WIN_COLORS.slate100 }]}>
            {yesPercent > 0 && (
              <View style={[styles.progressYes, { width: `${yesPercent}%` }]} />
            )}
            {noPercent > 0 && (
              <View style={[styles.progressNo, { width: `${noPercent}%` }]} />
            )}
          </View>
          <View style={[styles.progressLabels, isArabic && styles.rowReverse]}>
            <Text style={styles.progressLabelYes}>
              {yesVotes} {isArabic ? 'نعم' : 'Oui'} · {yesPercent}%
            </Text>
            <Text style={styles.progressLabelNo}>
              {noVotes} {isArabic ? 'لا' : 'Non'} · {noPercent}%
            </Text>
          </View>
        </View>
      )}

      {/* Sondage communautaire en 1 tap */}
      <View style={styles.voteSection}>
        <Text style={[styles.votePrompt, { color: textMuted }, isArabic && styles.textRight]}>
          {isArabic
            ? 'هل أنت في المكان؟ شارك حالة الكهرباء الآن:'
            : 'Sur place ? Confirmez l’état du courant :'}
        </Text>

        <View style={[styles.voteButtonsRow, isArabic && styles.rowReverse]}>
          <TouchableOpacity
            style={[
              styles.voteBtn,
              {
                backgroundColor:
                  userVote === 'yes'
                    ? 'rgba(16, 185, 129, 0.16)'
                    : isDark
                    ? WIN_COLORS.darkSurface
                    : WIN_COLORS.slate50,
                borderColor: userVote === 'yes' ? WIN_COLORS.success : theme?.cardBorder || WIN_COLORS.slate200,
              },
            ]}
            onPress={() => onVote(true)}
            disabled={votingLoading}
            activeOpacity={0.8}
          >
            {votingLoading ? (
              <ActivityIndicator size="small" color={WIN_COLORS.success} />
            ) : (
              <>
                <Ionicons name="bulb-outline" size={16} color={WIN_COLORS.success} />
                <Text style={[styles.voteBtnText, { color: isDark ? '#A7F3D0' : '#047857' }]}>
                  {isArabic ? 'نعم' : 'Courant ON'} ({yesVotes})
                </Text>
                {userVote === 'yes' && (
                  <Ionicons name="checkmark-circle" size={15} color={WIN_COLORS.success} />
                )}
              </>
            )}
          </TouchableOpacity>

          <TouchableOpacity
            style={[
              styles.voteBtn,
              {
                backgroundColor:
                  userVote === 'no'
                    ? 'rgba(239, 68, 68, 0.16)'
                    : isDark
                    ? WIN_COLORS.darkSurface
                    : WIN_COLORS.slate50,
                borderColor: userVote === 'no' ? WIN_COLORS.danger : theme?.cardBorder || WIN_COLORS.slate200,
              },
            ]}
            onPress={() => onVote(false)}
            disabled={votingLoading}
            activeOpacity={0.8}
          >
            {votingLoading ? (
              <ActivityIndicator size="small" color={WIN_COLORS.danger} />
            ) : (
              <>
                <Ionicons name="flash-off-outline" size={16} color={WIN_COLORS.danger} />
                <Text style={[styles.voteBtnText, { color: isDark ? '#FECACA' : '#B91C1C' }]}>
                  {isArabic ? 'مقطوعة' : 'Coupure'} ({noVotes})
                </Text>
                {userVote === 'no' && (
                  <Ionicons name="checkmark-circle" size={15} color={WIN_COLORS.danger} />
                )}
              </>
            )}
          </TouchableOpacity>
        </View>
      </View>
    </View>
  );
};

const styles = StyleSheet.create({
  container: {
    borderWidth: 1,
    borderRadius: 20,
    padding: 16,
    marginBottom: 12,
    gap: 14,
  },
  rowReverse: {
    flexDirection: 'row-reverse',
  },
  textRight: {
    textAlign: 'right',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    flex: 1,
  },
  iconOuterHalo: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  iconInnerCore: {
    width: 32,
    height: 32,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    flex: 1,
    gap: 2,
  },
  titleLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    flexWrap: 'wrap',
  },
  statusTitle: {
    fontSize: 15,
    fontWeight: '800',
  },
  confirmedPill: {
    paddingHorizontal: 7,
    paddingVertical: 2,
    borderRadius: 999,
  },
  confirmedPillText: {
    fontSize: 10.5,
    fontWeight: '800',
  },
  statusSubtitle: {
    fontSize: 12.5,
    lineHeight: 17,
  },
  lastUpdateBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: 999,
  },
  lastUpdateText: {
    fontSize: 11,
    fontWeight: '700',
  },
  progressSection: {
    gap: 6,
  },
  progressTrack: {
    flexDirection: 'row',
    height: 7,
    borderRadius: 999,
    overflow: 'hidden',
  },
  progressYes: {
    height: '100%',
    backgroundColor: WIN_COLORS.success,
  },
  progressNo: {
    height: '100%',
    backgroundColor: WIN_COLORS.danger,
  },
  progressLabels: {
    flexDirection: 'row',
    justifyContent: 'space-between',
  },
  progressLabelYes: {
    fontSize: 11.5,
    fontWeight: '700',
    color: WIN_COLORS.success,
  },
  progressLabelNo: {
    fontSize: 11.5,
    fontWeight: '700',
    color: WIN_COLORS.danger,
  },
  voteSection: {
    gap: 9,
  },
  votePrompt: {
    fontSize: 12.5,
    fontWeight: '600',
  },
  voteButtonsRow: {
    flexDirection: 'row',
    gap: 10,
  },
  voteBtn: {
    flex: 1,
    height: 44,
    borderRadius: 999,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingHorizontal: 10,
  },
  voteBtnText: {
    fontSize: 12.5,
    fontWeight: '800',
  },
});
