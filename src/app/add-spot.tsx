import { Ionicons } from '@expo/vector-icons';
import { Image } from 'expo-image';
import * as ImagePicker from 'expo-image-picker';
import { LinearGradient } from 'expo-linear-gradient';
import { router } from 'expo-router';
import React, { useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppTextInput, GradientButton, GradientCard } from '@/components/common';
import {
  APP_CONFIG,
  FontSizes,
  FontWeights,
  Gradients,
  Palette,
  Radii,
  ROUTES,
  Spacing,
  SPOT_TYPES,
  VEHICLE_TYPES,
  FontFamilies,
} from '@/constants';
import { uploadsApi } from '@/api';
import { useCreateSpot, useCurrentLocation, useSuggestedPrice } from '@/hooks';
import type { SpotType, VehicleType } from '@/types';
import { formatINR, getErrorMessage } from '@/utils';

const SPOT_TYPE_LIST: Array<{ value: SpotType; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { value: SPOT_TYPES.COVERED, label: 'Covered', icon: 'home' },
  { value: SPOT_TYPES.BASEMENT, label: 'Basement', icon: 'layers' },
  { value: SPOT_TYPES.OPEN, label: 'Open', icon: 'sunny' },
];

const VEHICLE_SIZE_LIST: Array<{ value: VehicleType; label: string }> = [
  { value: VEHICLE_TYPES.TWO_WHEELER, label: '2-Wheeler' },
  { value: VEHICLE_TYPES.HATCHBACK, label: 'Hatchback' },
  { value: VEHICLE_TYPES.SEDAN, label: 'Sedan' },
  { value: VEHICLE_TYPES.SUV, label: 'SUV' },
];

const PRESET_RULES = [
  'Keep entry pass visible',
  'Speed limit 10 km/h',
  'No overnight washing',
  'No honking in basement',
  'EV charging only with permission',
];

const SAMPLE_PHOTOS = [
  'https://placehold.co/800x600/1E1B4B/FFFFFF?text=Parking+Entrance',
  'https://placehold.co/800x600/312E81/FFFFFF?text=Allotted+Spot',
  'https://placehold.co/800x600/059669/FFFFFF?text=Covered+View',
];

export default function AddSpotScreen() {
  const [step, setStep] = useState<1 | 2 | 3>(1);

  // Step 1: Details
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [societyName, setSocietyName] = useState('');
  const [tower, setTower] = useState('');
  const [spotNumber, setSpotNumber] = useState('');
  const [address, setAddress] = useState('');
  const [city, setCity] = useState<string>('');
  const [pincode, setPincode] = useState('');
  const [lat, setLat] = useState<string>('');
  const [lng, setLng] = useState<string>('');
  const [gpsVerified, setGpsVerified] = useState(false);
  const [showManualCoords, setShowManualCoords] = useState(false);
  const [spotType, setSpotType] = useState<SpotType>(SPOT_TYPES.COVERED);
  const [vehicleSize, setVehicleSize] = useState<VehicleType>(VEHICLE_TYPES.SUV);
  const [hasEv, setHasEv] = useState(false);
  const [instantBook, setInstantBook] = useState(false);

  // Step 2: Photos & Rules
  const [photoInput, setPhotoInput] = useState('');
  const [photos, setPhotos] = useState<string[]>([]);
  const [uploadingPhotos, setUploadingPhotos] = useState(false);
  const [selectedRules, setSelectedRules] = useState<string[]>(['Keep entry pass visible']);

  // Step 3: Pricing & Declaration
  const [hourly, setHourly] = useState('30');
  const [daily, setDaily] = useState('120');
  const [monthly, setMonthly] = useState('2500');
  const [deposit, setDeposit] = useState('1000');
  const [ownershipProofUrl, setOwnershipProofUrl] = useState('');
  const [declaration, setDeclaration] = useState(false);

  const [stepError, setStepError] = useState<string | null>(null);

  const createSpotMutation = useCreateSpot();
  const gps = useCurrentLocation();

  const parsedLat = Number(lat);
  const parsedLng = Number(lng);
  const hasValidCoords =
    lat.trim() !== '' &&
    lng.trim() !== '' &&
    Number.isFinite(parsedLat) &&
    Number.isFinite(parsedLng) &&
    parsedLat >= -90 &&
    parsedLat <= 90 &&
    parsedLng >= -180 &&
    parsedLng <= 180;

  const suggestedPriceQuery = useSuggestedPrice(
    {
      lat: hasValidCoords ? parsedLat : APP_CONFIG.DEFAULT_COORDS.lat,
      lng: hasValidCoords ? parsedLng : APP_CONFIG.DEFAULT_COORDS.lng,
      type: spotType,
      vehicleSize,
    },
    step === 3
  );

  const handleUseCurrentLocation = async () => {
    setStepError(null);
    const resolved = await gps.fetchLocation();
    if (!resolved) return;

    setLat(String(resolved.lat));
    setLng(String(resolved.lng));
    setGpsVerified(true);
    if (resolved.address && !address.trim()) setAddress(resolved.address);
    if (resolved.city) setCity(resolved.city);
    if (resolved.pincode && !pincode.trim()) setPincode(resolved.pincode);
  };

  const suggestion = suggestedPriceQuery.data?.data as
    | {
        hourly?: { min: number; avg: number; max: number };
        daily?: { min: number; avg: number; max: number };
        monthly?: { min: number; avg: number; max: number };
      }
    | undefined;

  const handleBack = () => {
    Keyboard.dismiss();
    setStepError(null);
    if (step > 1) {
      setStep((step - 1) as 1 | 2);
    } else if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(ROUTES.HOME);
    }
  };

  const handleNext = () => {
    setStepError(null);
    if (step === 1) {
      if (title.trim().length < 5) {
        setStepError('Please enter a spot title (min 5 characters).');
        return;
      }
      if (address.trim().length < 5) {
        setStepError('Please enter the full address.');
        return;
      }
      if (!hasValidCoords) {
        setStepError('Please capture your spot location using GPS (or enter coordinates manually).');
        return;
      }
      if (pincode && !/^\d{6}$/.test(pincode.trim())) {
        setStepError('Pincode must be exactly 6 digits.');
        return;
      }
      setStep(2);
    } else if (step === 2) {
      setStep(3);
    }
  };

  const handleAddPhotoUrl = () => {
    const trimmed = photoInput.trim();
    if (!/^https?:\/\/.+/.test(trimmed)) {
      setStepError('Please enter a valid http(s) image URL.');
      return;
    }
    if (photos.length >= 10) {
      setStepError('Maximum 10 photos allowed.');
      return;
    }
    setPhotos((prev) => [...prev, trimmed]);
    setPhotoInput('');
    setStepError(null);
  };

  const uploadPickedAssets = async (assets: ImagePicker.ImagePickerAsset[]) => {
    if (assets.length === 0) return;
    setUploadingPhotos(true);
    setStepError(null);
    try {
      const formData = new FormData();
      assets.forEach((asset, idx) => {
        const ext = (asset.fileName?.split('.').pop() || 'jpg').toLowerCase();
        const mime = asset.mimeType || (ext === 'png' ? 'image/png' : 'image/jpeg');
        formData.append('files', {
          uri: asset.uri,
          name: asset.fileName || `spot-${Date.now()}-${idx}.${ext}`,
          type: mime,
        } as unknown as Blob);
      });
      const res = await uploadsApi.uploadMultiple(formData);
      const uploadedUrls = res.data.files.map((f) => f.url);
      setPhotos((prev) => Array.from(new Set([...prev, ...uploadedUrls])).slice(0, 10));
    } catch (err) {
      setStepError(getErrorMessage(err));
    } finally {
      setUploadingPhotos(false);
    }
  };

  const handlePickFromGallery = async () => {
    const remaining = 10 - photos.length;
    if (remaining <= 0) {
      setStepError('Maximum 10 photos allowed.');
      return;
    }
    const perm = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Needed', 'Please allow gallery access to upload spot photos.');
      return;
    }
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsMultipleSelection: true,
      selectionLimit: remaining,
      quality: 0.75,
    });
    if (!result.canceled) {
      await uploadPickedAssets(result.assets);
    }
  };

  const handleTakePhoto = async () => {
    if (photos.length >= 10) {
      setStepError('Maximum 10 photos allowed.');
      return;
    }
    const perm = await ImagePicker.requestCameraPermissionsAsync();
    if (!perm.granted) {
      Alert.alert('Permission Needed', 'Please allow camera access to photograph your spot.');
      return;
    }
    const result = await ImagePicker.launchCameraAsync({
      mediaTypes: ['images'],
      quality: 0.75,
    });
    if (!result.canceled) {
      await uploadPickedAssets(result.assets);
    }
  };

  const handleAddSamplePhotos = () => {
    const merged = Array.from(new Set([...photos, ...SAMPLE_PHOTOS])).slice(0, 10);
    setPhotos(merged);
    setStepError(null);
  };

  const toggleRule = (rule: string) => {
    setSelectedRules((prev) =>
      prev.includes(rule) ? prev.filter((item) => item !== rule) : [...prev, rule]
    );
  };

  const handleSubmit = (submitAsDraft: boolean) => {
    setStepError(null);
    if (!submitAsDraft) {
      if (photos.length < 3) {
        setStepError('At least 3 photos are required to submit for review (or Save as Draft).');
        return;
      }
      if (!declaration) {
        setStepError('Please confirm the society permission declaration before submitting.');
        return;
      }
    }

    Keyboard.dismiss();

    const payload: Record<string, unknown> = {
      title: title.trim(),
      ...(description.trim() ? { description: description.trim() } : {}),
      ...(societyName.trim() ? { societyName: societyName.trim() } : {}),
      ...(tower.trim() ? { tower: tower.trim() } : {}),
      ...(spotNumber.trim() ? { spotNumber: spotNumber.trim() } : {}),
      address: address.trim(),
      city: city.trim() || APP_CONFIG.DEFAULT_CITY,
      ...(pincode.trim() ? { pincode: pincode.trim() } : {}),
      lat: parsedLat,
      lng: parsedLng,
      // Send live device GPS coordinates so backend enforces PRD geo-verification check
      ...(gpsVerified && gps.location
        ? { hostLat: gps.location.lat, hostLng: gps.location.lng }
        : {}),
      type: spotType,
      vehicleSize,
      hasEv,
      instantBook,
      photos,
      rules: selectedRules,
      ...(ownershipProofUrl.trim() ? { ownershipProofUrl: ownershipProofUrl.trim() } : {}),
      societyDeclaration: declaration,
      submitAsDraft,
      pricing: {
        hourly: Number(hourly) > 0 ? Number(hourly) : null,
        daily: Number(daily) > 0 ? Number(daily) : null,
        monthly: Number(monthly) > 0 ? Number(monthly) : null,
        deposit: Number(deposit) >= 0 ? Number(deposit) : 0,
      },
    };

    createSpotMutation.mutate(payload, {
      onSuccess: () => {
        Alert.alert(
          submitAsDraft ? 'Saved as Draft' : 'Submitted for Review!',
          submitAsDraft
            ? 'Your listing is saved. You can finish adding photos and submit anytime.'
            : 'Your spot has been submitted for admin approval (within 24 hrs).',
          [{ text: 'Back to Home', onPress: () => router.replace(ROUTES.HOME) }]
        );
      },
    });
  };

  const apiError = createSpotMutation.isError ? getErrorMessage(createSpotMutation.error) : null;

  return (
    <LinearGradient colors={Gradients.hero} style={styles.root}>
      <SafeAreaView style={styles.safeArea}>
        {/* Header */}
        <View style={styles.header}>
          <Pressable
            onPress={handleBack}
            style={({ pressed }) => [styles.backButton, pressed && styles.pressed]}>
            <Ionicons name="arrow-back" size={20} color={Palette.ink} />
          </Pressable>
          <View style={styles.flex}>
            <Text style={styles.headerTitle}>List Your Spot</Text>
            <Text style={styles.headerSub}>
              Step {step} of 3 •{' '}
              {step === 1 ? 'Spot Details' : step === 2 ? 'Photos & Rules' : 'Pricing & Submit'}
            </Text>
          </View>
        </View>

        {/* Progress Bar */}
        <View style={styles.progressWrap}>
          {[1, 2, 3].map((idx) => (
            <View
              key={idx}
              style={[styles.progressSegment, idx <= step && styles.progressSegmentActive]}
            />
          ))}
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {step === 1 ? (
              <GradientCard style={styles.card}>
                <AppTextInput
                  label="Listing Title *"
                  placeholder="e.g. Covered Spot near Metro Station"
                  value={title}
                  onChangeText={setTitle}
                />
                <AppTextInput
                  label="Society / Building Name"
                  placeholder="e.g. Apex Green Apartments"
                  value={societyName}
                  onChangeText={setSocietyName}
                />
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <AppTextInput
                      label="Tower"
                      placeholder="Tower B"
                      value={tower}
                      onChangeText={setTower}
                    />
                  </View>
                  <View style={styles.flex}>
                    <AppTextInput
                      label="Spot No."
                      placeholder="B-104"
                      value={spotNumber}
                      onChangeText={setSpotNumber}
                    />
                  </View>
                </View>
                <AppTextInput
                  label="Full Address *"
                  placeholder="Society name, street, city"
                  value={address}
                  onChangeText={setAddress}
                />
                <View style={styles.row}>
                  <View style={styles.flex}>
                    <AppTextInput label="City" value={city} onChangeText={setCity} />
                  </View>
                  <View style={styles.flex}>
                    <AppTextInput
                      label="Pincode"
                      placeholder="e.g. 160071"
                      keyboardType="number-pad"
                      maxLength={6}
                      value={pincode}
                      onChangeText={setPincode}
                    />
                  </View>
                </View>
                {/* Dynamic GPS Location Picker */}
                <View style={styles.locationCard}>
                  <View style={styles.rowBetween}>
                    <View style={styles.locTitleRow}>
                      <Ionicons
                        name={gpsVerified ? 'checkmark-circle' : 'location'}
                        size={18}
                        color={gpsVerified ? Palette.emerald400 : Palette.indigo400}
                      />
                      <Text style={styles.fieldLabel}>Spot GPS Location *</Text>
                    </View>
                    {gpsVerified ? (
                      <View style={styles.gpsBadge}>
                        <Text style={styles.gpsBadgeText}>GPS Verified</Text>
                      </View>
                    ) : null}
                  </View>

                  {hasValidCoords ? (
                    <Text style={styles.coordsText}>
                      Pinned: {parsedLat.toFixed(5)}, {parsedLng.toFixed(5)}
                    </Text>
                  ) : (
                    <Text style={styles.coordsHint}>
                      Tap below while standing at your parking spot to auto-fill GPS &amp; address.
                    </Text>
                  )}

                  {gps.error ? <Text style={styles.gpsError}>{gps.error}</Text> : null}

                  <Pressable
                    onPress={handleUseCurrentLocation}
                    disabled={gps.loading}
                    style={({ pressed }) => [styles.gpsButton, pressed && styles.pressed]}>
                    {gps.loading ? (
                      <ActivityIndicator size="small" color={Palette.white} />
                    ) : (
                      <Ionicons name="locate" size={18} color={Palette.white} />
                    )}
                    <Text style={styles.gpsButtonText}>
                      {gps.loading
                        ? 'Fetching GPS location...'
                        : hasValidCoords
                          ? 'Refresh Current Location'
                          : 'Use My Current Location'}
                    </Text>
                  </Pressable>

                  <Pressable
                    onPress={() => setShowManualCoords((prev) => !prev)}
                    style={styles.manualToggle}>
                    <Text style={styles.manualToggleText}>
                      {showManualCoords ? 'Hide manual coordinates' : 'Enter coordinates manually'}
                    </Text>
                  </Pressable>

                  {showManualCoords ? (
                    <View style={styles.row}>
                      <View style={styles.flex}>
                        <AppTextInput
                          label="Latitude"
                          placeholder="28.6279"
                          keyboardType="decimal-pad"
                          value={lat}
                          onChangeText={(val) => {
                            setLat(val);
                            setGpsVerified(false);
                          }}
                        />
                      </View>
                      <View style={styles.flex}>
                        <AppTextInput
                          label="Longitude"
                          placeholder="77.3649"
                          keyboardType="decimal-pad"
                          value={lng}
                          onChangeText={(val) => {
                            setLng(val);
                            setGpsVerified(false);
                          }}
                        />
                      </View>
                    </View>
                  ) : null}
                </View>

                <Text style={styles.fieldLabel}>Spot Type</Text>
                <View style={styles.chipWrap}>
                  {SPOT_TYPE_LIST.map((item) => {
                    const active = spotType === item.value;
                    return (
                      <Pressable
                        key={item.value}
                        onPress={() => setSpotType(item.value)}
                        style={[styles.chip, active && styles.chipActive]}>
                        <Ionicons
                          name={item.icon}
                          size={14}
                          color={active ? Palette.white : Palette.slate300}
                        />
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <Text style={styles.fieldLabel}>Vehicle Size Supported</Text>
                <View style={styles.chipWrap}>
                  {VEHICLE_SIZE_LIST.map((item) => {
                    const active = vehicleSize === item.value;
                    return (
                      <Pressable
                        key={item.value}
                        onPress={() => setVehicleSize(item.value)}
                        style={[styles.chip, active && styles.chipActive]}>
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {item.label}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>

                <View style={styles.toggleRow}>
                  <View style={styles.flex}>
                    <Text style={styles.toggleTitle}>EV Charging Available</Text>
                    <Text style={styles.toggleSub}>Show badge for EV drivers</Text>
                  </View>
                  <Switch
                    value={hasEv}
                    onValueChange={setHasEv}
                    trackColor={{ false: Palette.slate700, true: Palette.cyan500 }}
                    thumbColor={Palette.white}
                  />
                </View>

                <View style={styles.toggleRow}>
                  <View style={styles.flex}>
                    <Text style={styles.toggleTitle}>Instant Book</Text>
                    <Text style={styles.toggleSub}>Auto-confirm verified bookings</Text>
                  </View>
                  <Switch
                    value={instantBook}
                    onValueChange={setInstantBook}
                    trackColor={{ false: Palette.slate700, true: Palette.emerald500 }}
                    thumbColor={Palette.white}
                  />
                </View>

                <AppTextInput
                  label="Description (Optional)"
                  placeholder="Entry gate instructions, landmarks..."
                  value={description}
                  onChangeText={setDescription}
                />
              </GradientCard>
            ) : null}

            {step === 2 ? (
              <GradientCard style={styles.card}>
                <View style={styles.rowBetween}>
                  <Text style={styles.fieldLabel}>Spot Photos (min 3 to submit)</Text>
                  <View
                    style={[
                      styles.countBadge,
                      photos.length >= 3 && styles.countBadgeReady,
                    ]}>
                    <Text
                      style={[
                        styles.countBadgeText,
                        photos.length >= 3 && { color: Palette.emerald400 },
                      ]}>
                      {photos.length}/3
                    </Text>
                  </View>
                </View>

                <View style={styles.row}>
                  <Pressable
                    onPress={handlePickFromGallery}
                    disabled={uploadingPhotos}
                    style={[styles.gpsButton, styles.flex]}>
                    {uploadingPhotos ? (
                      <ActivityIndicator size="small" color={Palette.white} />
                    ) : (
                      <Ionicons name="images-outline" size={18} color={Palette.white} />
                    )}
                    <Text style={styles.gpsButtonText}>
                      {uploadingPhotos ? 'Uploading...' : 'Pick Gallery'}
                    </Text>
                  </Pressable>
                  <Pressable
                    onPress={handleTakePhoto}
                    disabled={uploadingPhotos}
                    style={[styles.gpsButton, styles.flex, { backgroundColor: Palette.emerald600 }]}>
                    <Ionicons name="camera-outline" size={18} color={Palette.white} />
                    <Text style={styles.gpsButtonText}>Camera</Text>
                  </Pressable>
                </View>

                <View style={styles.row}>
                  <View style={styles.flex}>
                    <AppTextInput
                      placeholder="https://example.com/spot.jpg"
                      autoCapitalize="none"
                      value={photoInput}
                      onChangeText={setPhotoInput}
                    />
                  </View>
                  <Pressable onPress={handleAddPhotoUrl} style={styles.addBtn}>
                    <Ionicons name="add" size={22} color={Palette.white} />
                  </Pressable>
                </View>

                <Pressable onPress={handleAddSamplePhotos} style={styles.sampleChip}>
                  <Ionicons name="sparkles" size={14} color={Palette.spruce900} />
                  <Text style={styles.sampleChipText}>Add 3 sample photos (for quick testing)</Text>
                </Pressable>

                {photos.length > 0 ? (
                  <View style={styles.photoGrid}>
                    {photos.map((url, idx) => (
                      <View key={`${url}-${idx}`} style={styles.photoThumbWrap}>
                        <Image source={{ uri: url }} style={styles.photoThumb} contentFit="cover" />
                        <Pressable
                          onPress={() => setPhotos((prev) => prev.filter((_, i) => i !== idx))}
                          style={styles.removePhotoBtn}>
                          <Ionicons name="close" size={14} color={Palette.white} />
                        </Pressable>
                      </View>
                    ))}
                  </View>
                ) : null}

                <Text style={[styles.fieldLabel, { marginTop: 8 }]}>Parking Rules</Text>
                <View style={styles.chipWrap}>
                  {PRESET_RULES.map((rule) => {
                    const active = selectedRules.includes(rule);
                    return (
                      <Pressable
                        key={rule}
                        onPress={() => toggleRule(rule)}
                        style={[styles.chip, active && styles.chipActiveEmerald]}>
                        <Ionicons
                          name={active ? 'checkmark' : 'add'}
                          size={14}
                          color={active ? Palette.white : Palette.slate300}
                        />
                        <Text style={[styles.chipText, active && styles.chipTextActive]}>
                          {rule}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              </GradientCard>
            ) : null}

            {step === 3 ? (
              <GradientCard style={styles.card}>
                {/* Suggested Market Range — Obsidian Pine */}
                {suggestion ? (
                  <LinearGradient
                    colors={Gradients.cardRail}
                    style={styles.suggestionBox}>
                    <View style={styles.rowBetween}>
                      <Text style={styles.suggestionTitle}>Suggested Market Price</Text>
                      <Ionicons name="trending-up" size={16} color={Palette.emerald400} />
                    </View>
                    <Text style={styles.suggestionText}>
                      Hourly: {formatINR(suggestion.hourly?.min)}–{formatINR(suggestion.hourly?.max)} •{' '}
                      Daily: {formatINR(suggestion.daily?.avg)} •{' '}
                      Monthly: {formatINR(suggestion.monthly?.avg)}
                    </Text>
                  </LinearGradient>
                ) : null}

                <View style={styles.row}>
                  <View style={styles.flex}>
                    <AppTextInput
                      label="Hourly (₹)"
                      keyboardType="number-pad"
                      value={hourly}
                      onChangeText={setHourly}
                    />
                  </View>
                  <View style={styles.flex}>
                    <AppTextInput
                      label="Daily (₹)"
                      keyboardType="number-pad"
                      value={daily}
                      onChangeText={setDaily}
                    />
                  </View>
                </View>

                <View style={styles.row}>
                  <View style={styles.flex}>
                    <AppTextInput
                      label="Monthly (₹)"
                      keyboardType="number-pad"
                      value={monthly}
                      onChangeText={setMonthly}
                    />
                  </View>
                  <View style={styles.flex}>
                    <AppTextInput
                      label="Deposit (₹)"
                      keyboardType="number-pad"
                      value={deposit}
                      onChangeText={setDeposit}
                    />
                  </View>
                </View>

                <AppTextInput
                  label="Ownership / Allotment Proof URL (Optional)"
                  placeholder="https://example.com/allotment-letter.pdf"
                  autoCapitalize="none"
                  value={ownershipProofUrl}
                  onChangeText={setOwnershipProofUrl}
                />

                {/* Society Declaration Checkbox */}
                <Pressable
                  onPress={() => setDeclaration((prev) => !prev)}
                  style={[styles.declBox, declaration && styles.declBoxChecked]}>
                  <View style={[styles.radioOuter, declaration && styles.radioOuterSelected]}>
                    {declaration ? (
                      <Ionicons name="checkmark" size={14} color={Palette.white} />
                    ) : null}
                  </View>
                  <Text style={styles.declText}>
                    I confirm this spot is legally allotted/rented to me and society rules allow
                    short-term guest parking.
                  </Text>
                </Pressable>
              </GradientCard>
            ) : null}

            {/* Error Banner */}
            {stepError || apiError ? (
              <View style={styles.errorBanner}>
                <Ionicons name="alert-circle" size={18} color={Palette.rose500} />
                <Text style={styles.errorBannerText}>{stepError ?? apiError}</Text>
              </View>
            ) : null}

            {/* Footer Action Buttons */}
            {step < 3 ? (
              <GradientButton
                title="Continue"
                onPress={handleNext}
                rightIcon={<Ionicons name="arrow-forward" size={20} color={Palette.white} />}
              />
            ) : (
              <View style={styles.submitStack}>
                <GradientButton
                  title="Submit for Review"
                  colors={Gradients.emerald}
                  loading={createSpotMutation.isPending}
                  onPress={() => handleSubmit(false)}
                  rightIcon={<Ionicons name="checkmark-done" size={20} color={Palette.white} />}
                />
                <Pressable
                  onPress={() => handleSubmit(true)}
                  disabled={createSpotMutation.isPending}
                  style={styles.draftBtn}>
                  <Text style={styles.draftBtnText}>Save as Draft</Text>
                </Pressable>
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </LinearGradient>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  flex: { flex: 1 },
  safeArea: { flex: 1 },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: Spacing.base,
    paddingTop: Spacing.lg,
    paddingBottom: Spacing.md,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: Radii.full,
    alignItems: 'center',
    justifyContent: 'center',
    marginLeft: -6,
  },
  headerTitle: {
    color: Palette.ink,
    fontSize: FontSizes.xl,
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold
  },
  headerSub: {
    color: Palette.inkMuted,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium
  },
  progressWrap: {
    flexDirection: 'row',
    gap: 6,
    paddingHorizontal: Spacing.base,
    marginBottom: Spacing.md,
  },
  progressSegment: {
    flex: 1,
    height: 4,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceMuted,
  },
  progressSegmentActive: {
    backgroundColor: Palette.spruce900,
  },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing['2xl'],
    gap: Spacing.base,
  },
  card: {
    gap: Spacing.md,
    padding: Spacing.base,
  },
  row: {
    flexDirection: 'row',
    gap: 10,
    alignItems: 'flex-end',
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  fieldLabel: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceMuted,
    borderWidth: 1,
    borderColor: Palette.border,
  },
  chipActive: {
    backgroundColor: Palette.spruce900,
    borderColor: Palette.spruce900,
  },
  chipActiveEmerald: {
    backgroundColor: Palette.spruce900,
    borderColor: Palette.spruce900,
  },
  chipText: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  chipTextActive: {
    color: Palette.white,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: 6,
    borderTopWidth: 1,
    borderTopColor: Palette.border,
  },
  toggleTitle: {
    color: Palette.ink,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  toggleSub: {
    color: Palette.inkMuted,
    fontSize: FontSizes.xs,
  },
  countBadge: {
    paddingHorizontal: 10,
    paddingVertical: 3,
    borderRadius: Radii.full,
    backgroundColor: Palette.surfaceMuted,
  },
  countBadgeReady: {
    backgroundColor: Palette.spruce50,
  },
  countBadgeText: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  addBtn: {
    width: 46,
    height: 46,
    borderRadius: Radii.md,
    backgroundColor: Palette.spruce900,
    alignItems: 'center',
    justifyContent: 'center',
  },
  sampleChip: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingHorizontal: 12,
    paddingVertical: 7,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
  },
  sampleChipText: {
    color: Palette.spruce900,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  photoGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 10,
  },
  photoThumbWrap: {
    width: '30.5%',
    aspectRatio: 1.2,
    borderRadius: Radii.md,
    overflow: 'hidden',
    position: 'relative',
  },
  photoThumb: {
    width: '100%',
    height: '100%',
  },
  removePhotoBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: Radii.full,
    backgroundColor: 'rgba(17, 21, 20, 0.85)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  suggestionBox: {
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.railBorder,
    gap: 4,
    overflow: 'hidden',
  },
  suggestionTitle: {
    color: Palette.emerald400,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  suggestionText: {
    color: Palette.white,
    fontSize: FontSizes.xs,
    lineHeight: 18,
  },
  declBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: Spacing.md,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surfaceSubtle,
  },
  declBoxChecked: {
    borderColor: Palette.spruce900,
    backgroundColor: Palette.spruce50,
  },
  radioOuter: {
    width: 22,
    height: 22,
    borderRadius: Radii.full,
    borderWidth: 2,
    borderColor: Palette.borderStrong,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
    marginTop: 1,
  },
  radioOuterSelected: {
    borderColor: Palette.spruce900,
    backgroundColor: Palette.spruce900,
  },
  declText: {
    flex: 1,
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    lineHeight: 18,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.dangerSoft,
    borderWidth: 1,
    borderColor: Palette.dangerBorder,
    borderRadius: Radii.md,
    paddingHorizontal: 12,
    paddingVertical: 10,
  },
  errorBannerText: {
    flex: 1,
    color: Palette.red500,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.medium, fontFamily: FontFamilies.medium
  },
  submitStack: {
    gap: 10,
  },
  draftBtn: {
    height: 42,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.borderStrong,
    backgroundColor: Palette.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  draftBtnText: {
    color: Palette.ink,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  pressed: {
    opacity: 0.8,
  },
  locationCard: {
    backgroundColor: Palette.surfaceSubtle,
    borderRadius: Radii.md,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: Spacing.md,
    gap: 10,
  },
  locTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  gpsBadge: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
  },
  gpsBadgeText: {
    color: Palette.spruce700,
    fontSize: 10,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  coordsText: {
    color: Palette.spruce700,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  coordsHint: {
    color: Palette.inkMuted,
    fontSize: FontSizes.xs,
    lineHeight: 17,
  },
  gpsError: {
    color: Palette.red500,
    fontSize: FontSizes.xs,
  },
  gpsButton: {
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Palette.spruce900,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
  },
  gpsButtonText: {
    color: Palette.white,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  manualToggle: {
    alignSelf: 'center',
    paddingVertical: 2,
  },
  manualToggleText: {
    color: Palette.spruce900,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
});
