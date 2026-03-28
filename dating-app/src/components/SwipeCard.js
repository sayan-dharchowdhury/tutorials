import React, { useRef } from 'react';
import {
  View,
  Text,
  Image,
  StyleSheet,
  Dimensions,
  Animated,
  PanResponder,
  TouchableOpacity,
} from 'react-native';
import { LinearGradient } from 'expo-linear-gradient';
import { Ionicons } from '@expo/vector-icons';
import { colors, fonts, radius, shadow } from '../utils/theme';

const { width: SCREEN_W, height: SCREEN_H } = Dimensions.get('window');
export const CARD_W = SCREEN_W - 32;
export const CARD_H = SCREEN_H * 0.62;
const SWIPE_THRESHOLD = SCREEN_W * 0.28;
const ROTATION_ANGLE = 12;

export default function SwipeCard({ profile, onSwipeLeft, onSwipeRight, onSuperLike, isTop }) {
  const pan = useRef(new Animated.ValueXY()).current;
  const [photoIndex, setPhotoIndex] = React.useState(0);
  const photos = profile.photos?.length ? profile.photos : ['https://via.placeholder.com/400x500'];

  const rotate = pan.x.interpolate({
    inputRange: [-SCREEN_W / 2, 0, SCREEN_W / 2],
    outputRange: [`-${ROTATION_ANGLE}deg`, '0deg', `${ROTATION_ANGLE}deg`],
    extrapolate: 'clamp',
  });

  const likeOpacity = pan.x.interpolate({
    inputRange: [0, SCREEN_W * 0.18],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });
  const nopeOpacity = pan.x.interpolate({
    inputRange: [-SCREEN_W * 0.18, 0],
    outputRange: [1, 0],
    extrapolate: 'clamp',
  });

  const panResponder = useRef(
    PanResponder.create({
      onStartShouldSetPanResponder: () => isTop,
      onPanResponderMove: Animated.event([null, { dx: pan.x, dy: pan.y }], {
        useNativeDriver: false,
      }),
      onPanResponderRelease: (_, { dx, dy }) => {
        if (dx > SWIPE_THRESHOLD) {
          swipeRight();
        } else if (dx < -SWIPE_THRESHOLD) {
          swipeLeft();
        } else if (dy < -SWIPE_THRESHOLD) {
          superLike();
        } else {
          Animated.spring(pan, { toValue: { x: 0, y: 0 }, useNativeDriver: false }).start();
        }
      },
    })
  ).current;

  const swipeRight = () => {
    Animated.timing(pan, {
      toValue: { x: SCREEN_W * 1.5, y: 0 },
      duration: 280,
      useNativeDriver: false,
    }).start(() => onSwipeRight?.(profile));
  };

  const swipeLeft = () => {
    Animated.timing(pan, {
      toValue: { x: -SCREEN_W * 1.5, y: 0 },
      duration: 280,
      useNativeDriver: false,
    }).start(() => onSwipeLeft?.(profile));
  };

  const superLike = () => {
    Animated.timing(pan, {
      toValue: { x: 0, y: -SCREEN_H },
      duration: 280,
      useNativeDriver: false,
    }).start(() => onSuperLike?.(profile));
  };

  const cardStyle = {
    transform: [{ translateX: pan.x }, { translateY: pan.y }, { rotate }],
  };

  return (
    <Animated.View
      style={[styles.card, isTop && cardStyle]}
      {...(isTop ? panResponder.panHandlers : {})}
    >
      {/* Photos */}
      <TouchableOpacity
        activeOpacity={1}
        style={StyleSheet.absoluteFill}
        onPress={() => setPhotoIndex((i) => (i + 1) % photos.length)}
      >
        <Image source={{ uri: photos[photoIndex] }} style={styles.photo} />
      </TouchableOpacity>

      {/* Photo dot indicators */}
      {photos.length > 1 && (
        <View style={styles.dots}>
          {photos.map((_, i) => (
            <View key={i} style={[styles.dot, i === photoIndex && styles.dotActive]} />
          ))}
        </View>
      )}

      {/* LIKE / NOPE stamp */}
      {isTop && (
        <>
          <Animated.View style={[styles.stamp, styles.likeStamp, { opacity: likeOpacity }]}>
            <Text style={styles.likeText}>LIKE</Text>
          </Animated.View>
          <Animated.View style={[styles.stamp, styles.nopeStamp, { opacity: nopeOpacity }]}>
            <Text style={styles.nopeText}>NOPE</Text>
          </Animated.View>
        </>
      )}

      {/* Profile info gradient */}
      <LinearGradient
        colors={['transparent', 'rgba(0,0,0,0.85)']}
        style={styles.gradient}
        pointerEvents="none"
      >
        <View style={styles.info}>
          <View style={styles.nameRow}>
            <Text style={styles.name}>{profile.displayName?.split(' ')[0]}</Text>
            {profile.age && <Text style={styles.age}>{profile.age}</Text>}
          </View>
          {profile.bio ? (
            <Text style={styles.bio} numberOfLines={2}>{profile.bio}</Text>
          ) : null}
          {profile.location?.city ? (
            <View style={styles.locationRow}>
              <Ionicons name="location-sharp" size={13} color="rgba(255,255,255,0.8)" />
              <Text style={styles.locationText}>{profile.location.city}</Text>
            </View>
          ) : null}
        </View>
      </LinearGradient>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  card: {
    position: 'absolute',
    width: CARD_W,
    height: CARD_H,
    borderRadius: radius.lg,
    overflow: 'hidden',
    backgroundColor: colors.card,
    ...shadow.card,
  },
  photo: {
    width: '100%',
    height: '100%',
    resizeMode: 'cover',
  },
  dots: {
    position: 'absolute',
    top: 10,
    left: 0,
    right: 0,
    flexDirection: 'row',
    justifyContent: 'center',
    gap: 4,
  },
  dot: {
    width: 28,
    height: 3,
    borderRadius: 2,
    backgroundColor: 'rgba(255,255,255,0.4)',
  },
  dotActive: { backgroundColor: '#fff' },
  stamp: {
    position: 'absolute',
    top: 40,
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 6,
    borderWidth: 3,
    transform: [{ rotate: '-20deg' }],
  },
  likeStamp: {
    left: 20,
    borderColor: colors.like,
  },
  likeText: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.like,
  },
  nopeStamp: {
    right: 20,
    borderColor: colors.nope,
    transform: [{ rotate: '20deg' }],
  },
  nopeText: {
    fontSize: 28,
    fontWeight: '800',
    color: colors.nope,
  },
  gradient: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    height: '55%',
    justifyContent: 'flex-end',
  },
  info: { padding: 18 },
  nameRow: { flexDirection: 'row', alignItems: 'baseline', gap: 8 },
  name: { fontSize: fonts.size.xxl, fontWeight: '700', color: '#fff' },
  age: { fontSize: fonts.size.xl, fontWeight: '400', color: '#fff' },
  bio: {
    fontSize: fonts.size.sm,
    color: 'rgba(255,255,255,0.88)',
    marginTop: 4,
    lineHeight: 19,
  },
  locationRow: { flexDirection: 'row', alignItems: 'center', gap: 3, marginTop: 6 },
  locationText: { fontSize: fonts.size.xs, color: 'rgba(255,255,255,0.8)' },
});
