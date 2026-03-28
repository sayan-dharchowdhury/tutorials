import React, { useState } from 'react';
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  TouchableOpacity,
  Image,
  TextInput,
  Alert,
  ActivityIndicator,
  Switch,
  Platform,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { doc, updateDoc, serverTimestamp } from 'firebase/firestore';
import { db } from '../services/firebase';
import { logout } from '../services/authService';
import { pickImage, takePhoto, uploadProfilePhoto, deleteProfilePhoto } from '../services/storageService';
import { useAuth } from '../context/AuthContext';
import { colors, fonts, radius, shadow } from '../utils/theme';

const MAX_PHOTOS = 6;

export default function ProfileScreen({ navigation }) {
  const { firebaseUser, userProfile } = useAuth();
  const insets = useSafeAreaInsets();
  const [saving, setSaving] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(null);
  const [bio, setBio] = useState(userProfile?.bio ?? '');
  const [age, setAge] = useState(userProfile?.age?.toString() ?? '');
  const [gender, setGender] = useState(userProfile?.gender ?? null);
  const [interestedIn, setInterestedIn] = useState(userProfile?.interestedIn ?? null);

  const photos = userProfile?.photos ?? [];

  const handleAddPhoto = () => {
    Alert.alert('Add Photo', 'Choose a source', [
      { text: 'Camera', onPress: () => addPhoto('camera') },
      { text: 'Library', onPress: () => addPhoto('library') },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const addPhoto = async (source) => {
    try {
      const uri = source === 'camera' ? await takePhoto() : await pickImage();
      if (!uri) return;
      setUploadProgress(0);
      await uploadProfilePhoto(uri, (p) => setUploadProgress(p));
      setUploadProgress(null);
    } catch (e) {
      Alert.alert('Upload failed', e.message);
      setUploadProgress(null);
    }
  };

  const handleDeletePhoto = (url) => {
    Alert.alert('Remove photo?', '', [
      { text: 'Remove', style: 'destructive', onPress: () => deleteProfilePhoto(url) },
      { text: 'Cancel', style: 'cancel' },
    ]);
  };

  const handleSave = async () => {
    setSaving(true);
    try {
      await updateDoc(doc(db, 'users', firebaseUser.uid), {
        bio: bio.trim(),
        age: age ? parseInt(age, 10) : null,
        gender,
        interestedIn,
        updatedAt: serverTimestamp(),
      });
      navigation.goBack?.();
    } catch (e) {
      Alert.alert('Save failed', e.message);
    } finally {
      setSaving(false);
    }
  };

  return (
    <View style={[styles.container, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <TouchableOpacity onPress={() => navigation.goBack?.()}>
          <Ionicons name="arrow-back" size={24} color={colors.text} />
        </TouchableOpacity>
        <Text style={styles.title}>My Profile</Text>
        <TouchableOpacity onPress={handleSave} disabled={saving}>
          {saving ? (
            <ActivityIndicator color={colors.primary} size="small" />
          ) : (
            <Text style={styles.saveBtn}>Save</Text>
          )}
        </TouchableOpacity>
      </View>

      <ScrollView showsVerticalScrollIndicator={false} contentContainerStyle={styles.scroll}>
        {/* Photos grid */}
        <Text style={styles.sectionLabel}>Photos</Text>
        <View style={styles.photoGrid}>
          {photos.map((url, i) => (
            <View key={url} style={styles.photoSlot}>
              <Image source={{ uri: url }} style={styles.photo} />
              <TouchableOpacity style={styles.photoDelete} onPress={() => handleDeletePhoto(url)}>
                <Ionicons name="close-circle" size={22} color={colors.nope} />
              </TouchableOpacity>
              {i === 0 && (
                <View style={styles.mainBadge}>
                  <Text style={styles.mainBadgeText}>Main</Text>
                </View>
              )}
            </View>
          ))}
          {photos.length < MAX_PHOTOS && (
            <TouchableOpacity style={styles.addPhotoSlot} onPress={handleAddPhoto}>
              {uploadProgress !== null ? (
                <View style={styles.progressOuter}>
                  <View style={[styles.progressInner, { width: `${uploadProgress * 100}%` }]} />
                </View>
              ) : (
                <Ionicons name="add" size={32} color={colors.primary} />
              )}
            </TouchableOpacity>
          )}
        </View>

        {/* Basic Info */}
        <Text style={styles.sectionLabel}>About me</Text>
        <View style={styles.card}>
          <Field
            label="Display name"
            value={userProfile?.displayName ?? ''}
            editable={false}
            note="From your login provider"
          />
          <Field
            label="Age"
            value={age}
            onChangeText={setAge}
            keyboardType="numeric"
            maxLength={2}
            placeholder="e.g. 25"
          />
          <TextInput
            style={styles.bioInput}
            placeholder="Write a short bio…"
            placeholderTextColor={colors.textLight}
            value={bio}
            onChangeText={setBio}
            maxLength={300}
            multiline
          />
          <Text style={styles.charCount}>{300 - bio.length} chars left</Text>
        </View>

        {/* Gender */}
        <Text style={styles.sectionLabel}>I am</Text>
        <View style={styles.chipRow}>
          {GENDERS.map((g) => (
            <Chip key={g} label={g} selected={gender === g} onPress={() => setGender(g)} />
          ))}
        </View>

        {/* Interested In */}
        <Text style={styles.sectionLabel}>Interested in</Text>
        <View style={styles.chipRow}>
          {GENDERS.map((g) => (
            <Chip key={g} label={g} selected={interestedIn === g} onPress={() => setInterestedIn(g)} />
          ))}
          <Chip label="Everyone" selected={interestedIn === null} onPress={() => setInterestedIn(null)} />
        </View>

        {/* Premium */}
        <TouchableOpacity
          style={styles.premiumBanner}
          onPress={() => navigation.navigate('Premium')}
        >
          <LinearGradient colors={['#FF4B6E', '#FF8C55']} style={styles.premiumGrad} start={{ x: 0, y: 0 }} end={{ x: 1, y: 0 }}>
            <Ionicons name="flash" size={22} color="#FFD700" />
            <Text style={styles.premiumText}>Upgrade to Spark Gold</Text>
            <Ionicons name="chevron-forward" size={18} color="#fff" />
          </LinearGradient>
        </TouchableOpacity>

        {/* Logout */}
        <TouchableOpacity style={styles.logoutBtn} onPress={() => logout()}>
          <Ionicons name="log-out-outline" size={20} color={colors.nope} />
          <Text style={styles.logoutText}>Log out</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const GENDERS = ['Man', 'Woman', 'Non-binary'];

function Field({ label, value, onChangeText, editable = true, note, ...rest }) {
  return (
    <View style={styles.field}>
      <Text style={styles.fieldLabel}>{label}</Text>
      <TextInput
        style={[styles.fieldInput, !editable && styles.fieldInputDisabled]}
        value={value}
        onChangeText={onChangeText}
        editable={editable}
        {...rest}
      />
      {note && <Text style={styles.fieldNote}>{note}</Text>}
    </View>
  );
}

function Chip({ label, selected, onPress }) {
  return (
    <TouchableOpacity
      style={[styles.chip, selected && styles.chipSelected]}
      onPress={onPress}
    >
      <Text style={[styles.chipText, selected && styles.chipTextSelected]}>{label}</Text>
    </TouchableOpacity>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.background },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: 20,
    paddingVertical: 14,
    backgroundColor: '#fff',
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
  },
  title: { fontSize: fonts.size.lg, fontWeight: '700', color: colors.text },
  saveBtn: { fontSize: fonts.size.md, fontWeight: '700', color: colors.primary },
  scroll: { padding: 20, paddingBottom: 60 },
  sectionLabel: {
    fontSize: fonts.size.sm,
    fontWeight: '700',
    color: colors.textLight,
    textTransform: 'uppercase',
    letterSpacing: 0.8,
    marginTop: 24,
    marginBottom: 10,
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  photoSlot: {
    width: '30%',
    aspectRatio: 4 / 5,
    borderRadius: radius.md,
    overflow: 'visible',
  },
  photo: {
    width: '100%',
    height: '100%',
    borderRadius: radius.md,
    resizeMode: 'cover',
  },
  photoDelete: { position: 'absolute', top: -8, right: -8, zIndex: 2 },
  mainBadge: {
    position: 'absolute',
    bottom: 6,
    left: 6,
    backgroundColor: colors.primary,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  mainBadgeText: { fontSize: 9, color: '#fff', fontWeight: '700' },
  addPhotoSlot: {
    width: '30%',
    aspectRatio: 4 / 5,
    borderRadius: radius.md,
    borderWidth: 2,
    borderColor: colors.border,
    borderStyle: 'dashed',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#fff',
  },
  progressOuter: {
    width: '70%',
    height: 4,
    backgroundColor: colors.border,
    borderRadius: 2,
    overflow: 'hidden',
  },
  progressInner: { height: '100%', backgroundColor: colors.primary },
  card: {
    backgroundColor: '#fff',
    borderRadius: radius.md,
    padding: 16,
    ...shadow.card,
  },
  field: { marginBottom: 14 },
  fieldLabel: { fontSize: fonts.size.xs, fontWeight: '600', color: colors.textLight, marginBottom: 4 },
  fieldInput: {
    fontSize: fonts.size.md,
    color: colors.text,
    borderBottomWidth: 1,
    borderBottomColor: colors.border,
    paddingVertical: 6,
  },
  fieldInputDisabled: { color: colors.textLight },
  fieldNote: { fontSize: fonts.size.xs, color: colors.textLight, marginTop: 2 },
  bioInput: {
    fontSize: fonts.size.md,
    color: colors.text,
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: 12,
    minHeight: 72,
    textAlignVertical: 'top',
  },
  charCount: { fontSize: fonts.size.xs, color: colors.textLight, alignSelf: 'flex-end', marginTop: 4 },
  chipRow: { flexDirection: 'row', flexWrap: 'wrap', gap: 10 },
  chip: {
    paddingHorizontal: 18,
    paddingVertical: 9,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.border,
    backgroundColor: '#fff',
  },
  chipSelected: { borderColor: colors.primary, backgroundColor: colors.primary + '15' },
  chipText: { fontSize: fonts.size.sm, color: colors.textLight, fontWeight: '600' },
  chipTextSelected: { color: colors.primary },
  premiumBanner: { marginTop: 28, borderRadius: radius.md, overflow: 'hidden', ...shadow.btn },
  premiumGrad: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    padding: 18,
  },
  premiumText: { flex: 1, fontSize: fonts.size.md, fontWeight: '700', color: '#fff', marginLeft: 10 },
  logoutBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginTop: 32,
    paddingVertical: 14,
    borderRadius: radius.full,
    borderWidth: 1.5,
    borderColor: colors.nope + '66',
  },
  logoutText: { fontSize: fonts.size.md, fontWeight: '600', color: colors.nope },
});
