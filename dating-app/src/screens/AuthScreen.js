import React, { useRef } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Dimensions,
  Animated,
  Image,
  ActivityIndicator,
  Platform,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { useFacebookAuth, useGoogleAuth, useTwitterAuth } from '../services/authService';
import { colors, fonts, radius, shadow } from '../utils/theme';

const { width, height } = Dimensions.get('window');

export default function AuthScreen() {
  const { signInWithGoogle } = useGoogleAuth();
  const { signInWithFacebook } = useFacebookAuth();
  const { signInWithTwitter } = useTwitterAuth();
  const [loading, setLoading] = React.useState(null);

  const handleAuth = async (provider, action) => {
    setLoading(provider);
    try {
      await action();
    } catch (e) {
      console.error(`${provider} auth error:`, e);
    } finally {
      setLoading(null);
    }
  };

  return (
    <View style={styles.container}>
      {/* Background gradient */}
      <LinearGradient
        colors={['#FF4B6E', '#FF8C55']}
        style={StyleSheet.absoluteFill}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
      />

      {/* Logo / Hero */}
      <View style={styles.hero}>
        <View style={styles.logoRing}>
          <Ionicons name="flame" size={52} color="#fff" />
        </View>
        <Text style={styles.appName}>Spark</Text>
        <Text style={styles.tagline}>Find your flame ✨</Text>
      </View>

      {/* Auth buttons */}
      <View style={styles.sheet}>
        <Text style={styles.sheetTitle}>Get started</Text>
        <Text style={styles.sheetSub}>Sign in to start meeting people</Text>

        <AuthButton
          icon="logo-google"
          label="Continue with Google"
          color="#fff"
          textColor={colors.text}
          borderColor={colors.border}
          loading={loading === 'google'}
          onPress={() => handleAuth('google', signInWithGoogle)}
        />

        <AuthButton
          icon="logo-facebook"
          label="Continue with Facebook"
          color="#1877F2"
          textColor="#fff"
          loading={loading === 'facebook'}
          onPress={() => handleAuth('facebook', signInWithFacebook)}
        />

        <AuthButton
          icon="logo-twitter"
          label="Continue with X"
          color="#000"
          textColor="#fff"
          loading={loading === 'twitter'}
          onPress={() => handleAuth('twitter', signInWithTwitter)}
        />

        <Text style={styles.terms}>
          By continuing, you agree to our{' '}
          <Text style={styles.link}>Terms of Service</Text> and{' '}
          <Text style={styles.link}>Privacy Policy</Text>.
        </Text>
      </View>
    </View>
  );
}

function AuthButton({ icon, label, color, textColor, borderColor, loading, onPress }) {
  return (
    <TouchableOpacity
      style={[
        styles.authBtn,
        { backgroundColor: color },
        borderColor && { borderWidth: 1, borderColor },
        shadow.btn,
      ]}
      onPress={onPress}
      activeOpacity={0.85}
    >
      {loading ? (
        <ActivityIndicator color={textColor} />
      ) : (
        <>
          <Ionicons name={icon} size={22} color={textColor} style={styles.btnIcon} />
          <Text style={[styles.btnLabel, { color: textColor }]}>{label}</Text>
        </>
      )}
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  hero: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingTop: 60,
  },
  logoRing: {
    width: 96,
    height: 96,
    borderRadius: 48,
    backgroundColor: 'rgba(255,255,255,0.25)',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: 16,
  },
  appName: {
    fontSize: fonts.size.hero,
    fontWeight: '800',
    color: '#fff',
    letterSpacing: 1,
  },
  tagline: {
    fontSize: fonts.size.md,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 6,
  },
  sheet: {
    backgroundColor: '#fff',
    borderTopLeftRadius: radius.xl,
    borderTopRightRadius: radius.xl,
    padding: 28,
    paddingBottom: Platform.OS === 'ios' ? 44 : 28,
  },
  sheetTitle: {
    fontSize: fonts.size.xl,
    fontWeight: '700',
    color: colors.text,
    marginBottom: 4,
  },
  sheetSub: {
    fontSize: fonts.size.sm,
    color: colors.textLight,
    marginBottom: 24,
  },
  authBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    height: 52,
    borderRadius: radius.full,
    marginBottom: 12,
  },
  btnIcon: { position: 'absolute', left: 20 },
  btnLabel: { fontSize: fonts.size.md, fontWeight: '600' },
  terms: {
    marginTop: 16,
    fontSize: fonts.size.xs,
    color: colors.textLight,
    textAlign: 'center',
    lineHeight: 18,
  },
  link: { color: colors.primary, fontWeight: '600' },
});
