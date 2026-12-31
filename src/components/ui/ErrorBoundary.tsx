import React from 'react';
import { StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { WIN_COLORS } from '../../theme/colors';

interface ErrorBoundaryProps {
  children: React.ReactNode;
  fallbackTitle?: string;
  fallbackMessage?: string;
  retryLabel?: string;
}

interface ErrorBoundaryState {
  hasError: boolean;
  errorMessage: string | null;
}

/**
 * Global React ErrorBoundary preventing unhandled render errors from crashing the entire app.
 */
export class ErrorBoundary extends React.Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = {
    hasError: false,
    errorMessage: null,
  };

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      errorMessage: error?.message || null,
    };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('[ErrorBoundary] Unhandled render error:', error, info?.componentStack);
  }

  private handleReset = () => {
    this.setState({ hasError: false, errorMessage: null });
  };

  render(): React.ReactNode {
    if (!this.state.hasError) {
      return this.props.children;
    }

    return (
      <View style={styles.container}>
        <View style={styles.iconWrap}>
          <Ionicons name="alert-circle-outline" size={44} color={WIN_COLORS.danger} />
        </View>
        <Text style={styles.title}>
          {this.props.fallbackTitle || 'Une erreur inattendue est survenue'}
        </Text>
        <Text style={styles.message}>
          {this.props.fallbackMessage ||
            "L'écran a rencontré un problème. Appuyez sur Réessayer pour relancer l'application."}
        </Text>
        {__DEV__ && this.state.errorMessage ? (
          <Text style={styles.debugText} numberOfLines={3}>
            {this.state.errorMessage}
          </Text>
        ) : null}
        <TouchableOpacity
          style={styles.retryBtn}
          onPress={this.handleReset}
          activeOpacity={0.85}
          accessibilityRole="button"
          accessibilityLabel={this.props.retryLabel || 'Réessayer'}
        >
          <Ionicons name="refresh-outline" size={18} color={WIN_COLORS.white} />
          <Text style={styles.retryText}>{this.props.retryLabel || 'Réessayer'}</Text>
        </TouchableOpacity>
      </View>
    );
  }
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 28,
    backgroundColor: WIN_COLORS.slate50,
    gap: 12,
  },
  iconWrap: {
    width: 78,
    height: 78,
    borderRadius: 39,
    backgroundColor: 'rgba(239, 68, 68, 0.10)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 4,
  },
  title: {
    fontSize: 20,
    fontWeight: '900',
    color: WIN_COLORS.slate900,
    textAlign: 'center',
  },
  message: {
    fontSize: 14,
    lineHeight: 20,
    color: WIN_COLORS.slate600,
    textAlign: 'center',
  },
  debugText: {
    fontSize: 11.5,
    color: WIN_COLORS.danger,
    textAlign: 'center',
    marginTop: 4,
  },
  retryBtn: {
    marginTop: 10,
    height: 50,
    paddingHorizontal: 28,
    borderRadius: 999,
    backgroundColor: WIN_COLORS.blue,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  retryText: {
    color: WIN_COLORS.white,
    fontSize: 15,
    fontWeight: '800',
  },
});
