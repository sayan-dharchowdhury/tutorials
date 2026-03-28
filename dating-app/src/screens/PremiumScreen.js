/**
 * PremiumScreen — Spark Plus / Spark Gold subscription upgrade screen.
 * Powered by Nanobanana for payment processing.
 */
import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  ActivityIndicator,
  Alert,
  Linking,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import {
  PLANS,
  createCheckoutSession,
  fetchSubscription,
  cancelSubscription,
} from '../services/nanobananaService';
import { colors, fonts, radius, shadow } from '../utils/theme';

const PLAN_DATA = [
  {
    id: PLANS.SPARK_PLUS,
    name: 'Spark+',
    price: '$9.99/mo',
    color: ['#FF4B6E', '#FF8C55'],
    features: [
      { icon: 'heart', text: 'Unlimited Likes' },
      { icon: 'refresh', text: 'Rewind last swipe' },
      { icon: 'star', text: '5 Super Likes/day' },
      { icon: 'flash', text: '1 free Boost/month' },
      { icon: 'eye-off', text: 'Browse invisibly' },
    ],
  },
  {
    id: PLANS.SPARK_GOLD,
    name: 'Spark Gold',
    price: '$19.99/mo',
    color: ['#FFD700', '#FFA500'],
    features: [
      { icon: 'heart', text: 'Everything in Spark+' },
      { icon: 'people', text: 'See who liked you' },
      { icon: 'trophy', text: 'Daily Top Picks (10/day)' },
      { icon: 'flash', text: '5 free Boosts/month' },
      { icon: 'location', text: 'Change location (Passport)' },
    ],
  },
];

export default function PremiumScreen({ navigation }) {
  const insets = useSafeAreaInsets();
  const [selected, setSelected] = useState(PLANS.SPARK_GOLD);
  const [loading, setLoading] = useState(false);
  const [subscription, setSubscription] = useState(null);
  const [fetchingPlan, setFetchingPlan] = useState(true);

  useEffect(() => {
    fetchSubscription().then((sub) => {
      setSubscription(sub);
      setFetchingPlan(false);
    });
  }, []);

  const handleSubscribe = async () => {
    setLoading(true);
    try {
      const url = await createCheckoutSession(selected);
      await Linking.openURL(url);
    } catch (e) {
      Alert.alert('Payment Error', e.message ?? 'Something went wrong. Please try again.');
    } finally {
      setLoading(false);
    }
  };

  const handleCancel = () => {
    Alert.alert('Cancel Subscription', 'Are you sure you want to cancel?', [
      {
        text: 'Yes, Cancel',
        style: 'destructive',
        onPress: async () => {
          setLoading(true);
          try {
            await cancelSubscription(subscription.id);
            setSubscription(null);
          } catch (e) {
            Alert.alert('Error', e.message);
          } finally {
            setLoading(false);
          }
        },
      },
      { text: 'Keep Plan', style: 'cancel' },
    ]);
  };

  if (fetchingPlan) {
    return (
      <View style={styles.loadingContainer}>
        <ActivityIndicator color={colors.primary} size="large" />
      </View>
    );
  }

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack()}>
          <Ionicons name="close" size={26} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>Go Premium</Text>
        <View style={{ width: 26 }} />
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        <Text style={styles.hero}>Upgrade your experience ⚡</Text>
        <Text style={styles.heroSub}>More likes, more matches, more spark.</Text>

        {/* Plan cards */}
        {PLAN_DATA.map((plan) => (
          <TouchableOpacity
            key={plan.id}
            style={[styles.planCard, selected === plan.id && styles.planCardSelected]}
            onPress={() => setSelected(plan.id)}
            activeOpacity={0.85}
          >
            <LinearGradient
              colors={plan.color}
              style={styles.planGrad}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
            >
              <View style={styles.planHeader}>
                <Text style={styles.planName}>{plan.name}</Text>
                <Text style={styles.planPrice}>{plan.price}</Text>
              </View>
              {plan.features.map((f) => (
                <View key={f.text} style={styles.featureRow}>
                  <Ionicons name={f.icon} size={16} color="rgba(255,255,255,0.95)" />
                  <Text style={styles.featureText}>{f.text}</Text>
                </View>
              ))}
            </LinearGradient>
            {selected === plan.id && (
              <View style={styles.selectedBadge}>
                <Ionicons name="checkmark-circle" size={24} color={colors.primary} />
              </View>
            )}
          </TouchableOpacity>
        ))}

        {/* Active subscription info */}
        {subscription && (
          <View style={styles.activeSub}>
            <Ionicons name="shield-checkmark" size={20} color={colors.like} />
            <Text style={styles.activeSubText}>
              Active: {subscription.planId} — renews {subscription.currentPeriodEnd}
            </Text>
            <TouchableOpacity onPress={handleCancel}>
              <Text style={styles.cancelLink}>Cancel</Text>
            </TouchableOpacity>
          </View>
        )}
      </ScrollView>

      {/* CTA */}
      {!subscription && (
        <View style={[styles.footer, { paddingBottom: insets.bottom + 16 }]}>
          <TouchableOpacity
            style={styles.subscribeBtn}
            onPress={handleSubscribe}
            disabled={loading}
            activeOpacity={0.88}
          >
            {loading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <>
                <Ionicons name="flash" size={20} color="#FFD700" />
                <Text style={styles.subscribeBtnText}>
                  Continue with {PLAN_DATA.find((p) => p.id === selected)?.name}
                </Text>
              </>
            )}
          </TouchableOpacity>
          <Text style={styles.footerNote}>Powered by Nanobanana • Cancel anytime</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  loadingContainer: { flex: 1, alignItems: 'center', justifyContent: 'center' },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
  },
  title: { fontSize: fonts.size.lg, fontWeight: '700', color: colors.text },
  scroll: { padding: 20, paddingBottom: 100 },
  hero: { fontSize: fonts.size.xxl, fontWeight: '800', color: colors.text, marginBottom: 6 },
  heroSub: { fontSize: fonts.size.md, color: colors.textLight, marginBottom: 28 },
  planCard: {
    borderRadius: radius.lg,
    marginBottom: 16,
    overflow: 'hidden',
    borderWidth: 2.5,
    borderColor: 'transparent',
    ...shadow.card,
  },
  planCardSelected: { borderColor: colors.primary },
  planGrad: { padding: 20 },
  planHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 16,
  },
  planName: { fontSize: fonts.size.xl, fontWeight: '800', color: '#fff' },
  planPrice: { fontSize: fonts.size.lg, fontWeight: '700', color: 'rgba(255,255,255,0.9)' },
  featureRow: { flexDirection: 'row', alignItems: 'center', gap: 10, marginBottom: 8 },
  featureText: { fontSize: fonts.size.sm, color: '#fff' },
  selectedBadge: { position: 'absolute', top: 12, right: 12 },
  activeSub: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: colors.like + '18',
    padding: 14,
    borderRadius: radius.md,
    marginTop: 8,
  },
  activeSubText: { flex: 1, fontSize: fonts.size.sm, color: colors.text },
  cancelLink: { fontSize: fonts.size.sm, color: colors.nope, fontWeight: '600' },
  footer: {
    padding: 20,
    backgroundColor: '#fff',
    borderTopWidth: 1,
    borderTopColor: colors.border,
  },
  subscribeBtn: {
    height: 54,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    ...shadow.btn,
  },
  subscribeBtnText: { fontSize: fonts.size.md, fontWeight: '700', color: '#fff' },
  footerNote: {
    fontSize: fonts.size.xs,
    color: colors.textLight,
    textAlign: 'center',
    marginTop: 10,
  },
});
