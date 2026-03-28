import { ref, uploadBytesResumable, getDownloadURL, deleteObject } from 'firebase/storage';
import { doc, updateDoc, arrayUnion, arrayRemove } from 'firebase/firestore';
import { storage, db, auth } from './firebase';
import * as ImagePicker from 'expo-image-picker';
import * as ImageManipulator from 'expo-image-manipulator';

// ---------------------------------------------------------------------------
// Pick image from library
// ---------------------------------------------------------------------------
export async function pickImage() {
  const result = await ImagePicker.launchImageLibraryAsync({
    mediaTypes: ImagePicker.MediaTypeOptions.Images,
    allowsEditing: true,
    aspect: [4, 5],
    quality: 0.85,
  });
  if (result.canceled) return null;
  return result.assets[0].uri;
}

// ---------------------------------------------------------------------------
// Take photo with camera
// ---------------------------------------------------------------------------
export async function takePhoto() {
  const { status } = await ImagePicker.requestCameraPermissionsAsync();
  if (status !== 'granted') throw new Error('Camera permission denied');

  const result = await ImagePicker.launchCameraAsync({
    allowsEditing: true,
    aspect: [4, 5],
    quality: 0.85,
  });
  if (result.canceled) return null;
  return result.assets[0].uri;
}

// ---------------------------------------------------------------------------
// Compress & upload a profile photo, returns download URL
// ---------------------------------------------------------------------------
export async function uploadProfilePhoto(localUri, onProgress) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not authenticated');

  // Compress to max 1080px wide
  const compressed = await ImageManipulator.manipulateAsync(
    localUri,
    [{ resize: { width: 1080 } }],
    { compress: 0.8, format: ImageManipulator.SaveFormat.JPEG }
  );

  const filename = `profiles/${uid}/${Date.now()}.jpg`;
  const storageRef = ref(storage, filename);

  const blob = await uriToBlob(compressed.uri);
  const uploadTask = uploadBytesResumable(storageRef, blob);

  return new Promise((resolve, reject) => {
    uploadTask.on(
      'state_changed',
      (snapshot) => {
        const progress = snapshot.bytesTransferred / snapshot.totalBytes;
        onProgress?.(progress);
      },
      reject,
      async () => {
        const url = await getDownloadURL(uploadTask.snapshot.ref);
        // Save URL to Firestore user photos array
        await updateDoc(doc(db, 'users', uid), {
          photos: arrayUnion(url),
        });
        resolve(url);
      }
    );
  });
}

// ---------------------------------------------------------------------------
// Remove a photo from storage and Firestore
// ---------------------------------------------------------------------------
export async function deleteProfilePhoto(url) {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error('Not authenticated');

  try {
    const fileRef = ref(storage, url);
    await deleteObject(fileRef);
  } catch (_) {
    // If object doesn't exist, ignore
  }

  await updateDoc(doc(db, 'users', uid), {
    photos: arrayRemove(url),
  });
}

// ---------------------------------------------------------------------------
// Utility: URI → Blob
// ---------------------------------------------------------------------------
async function uriToBlob(uri) {
  const response = await fetch(uri);
  return response.blob();
}
