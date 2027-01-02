import { Ionicons } from '@expo/vector-icons';
import { LinearGradient } from 'expo-linear-gradient';
import { router, useLocalSearchParams, type Href } from 'expo-router';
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
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { AppTextInput, GradientButton, GradientCard } from '@/components/common';
import {
  FontSizes,
  FontWeights,
  Gradients,
  Palette,
  Radii,
  ROUTES,
  Spacing,
  VALIDATION_REGEX,
  VEHICLE_TYPES,
  FontFamilies,
} from '@/constants';
import {
  useAddVehicle,
  useDeleteVehicle,
  useKycRecords,
  useProfile,
  useSubmitKyc,
  useVehicles,
} from '@/hooks';
import { useAuthStore } from '@/store';
import type { KycRecord, VehicleType } from '@/types';
import { getErrorMessage } from '@/utils';

type TabKey = 'VEHICLES' | 'KYC';

const VEHICLE_TYPE_OPTIONS: Array<{ value: VehicleType; label: string; icon: keyof typeof Ionicons.glyphMap }> = [
  { value: VEHICLE_TYPES.TWO_WHEELER, label: '2-Wheeler', icon: 'bicycle' },
  { value: VEHICLE_TYPES.HATCHBACK, label: 'Hatchback', icon: 'car' },
  { value: VEHICLE_TYPES.SEDAN, label: 'Sedan', icon: 'car-sport' },
  { value: VEHICLE_TYPES.SUV, label: 'SUV', icon: 'bus' },
];

const KYC_TYPE_OPTIONS: Array<{ value: KycRecord['type']; label: string }> = [
  { value: 'DRIVING_LICENCE', label: 'Driving Licence' },
  { value: 'AADHAAR', label: 'Aadhaar' },
  { value: 'PAN', label: 'PAN Card' },
  { value: 'OWNERSHIP_PROOF', label: 'Allotment Proof' },
  { value: 'SELFIE', label: 'Selfie Match' },
  { value: 'BANK_PENNY_DROP', label: 'Bank / UPI' },
];

const STATUS_STYLE: Record<KycRecord['status'], { bg: string; color: string; label: string }> = {
  PENDING: { bg: Palette.amberSoft, color: Palette.amber500, label: 'Pending' },
  APPROVED: { bg: Palette.spruce50, color: Palette.spruce700, label: 'Approved' },
  REJECTED: { bg: Palette.dangerSoft, color: Palette.red500, label: 'Rejected' },
};

export default function KycVehiclesScreen() {
  const params = useLocalSearchParams<{ tab?: string }>();
  const initialTab: TabKey = params.tab === 'kyc' ? 'KYC' : 'VEHICLES';

  const user = useAuthStore((state) => state.user);
  const profileQuery = useProfile();
  const vehiclesQuery = useVehicles();
  const kycQuery = useKycRecords();
  const addVehicleMutation = useAddVehicle();
  const deleteVehicleMutation = useDeleteVehicle();
  const submitKycMutation = useSubmitKyc();

  const [tab, setTab] = useState<TabKey>(initialTab);

  // Vehicle form state
  const [plateNo, setPlateNo] = useState('');
  const [vehicleType, setVehicleType] = useState<VehicleType>(VEHICLE_TYPES.SEDAN);
  const [makeModel, setMakeModel] = useState('');
  const [color, setColor] = useState('');
  const [rcDocUrl, setRcDocUrl] = useState('');
  const [vehicleError, setVehicleError] = useState<string | null>(null);

  // KYC form state
  const [kycType, setKycType] = useState<KycRecord['type']>('DRIVING_LICENCE');
  const [referenceNumber, setReferenceNumber] = useState('');
  const [documentUrl, setDocumentUrl] = useState('');
  const [kycError, setKycError] = useState<string | null>(null);

  const vehicles = vehiclesQuery.data?.data ?? [];
  const kycRecords = kycQuery.data?.data ?? [];
  const trustLevel = profileQuery.data?.data?.trustLevel ?? user?.trustLevel ?? 'BASIC';

  const handleBack = () => {
    Keyboard.dismiss();
    if (router.canGoBack()) router.back();
    else router.replace(ROUTES.HOME);
  };

  const handleAddVehicle = () => {
    const cleanPlate = plateNo.trim().toUpperCase().replace(/\s+/g, '');
    if (!VALIDATION_REGEX.PLATE_NO.test(cleanPlate)) {
      setVehicleError('Enter a valid plate number (e.g. UP16AB1234)');
      return;
    }
    if (rcDocUrl.trim() && !/^https?:\/\/.+/.test(rcDocUrl.trim())) {
      setVehicleError('RC document URL must start with http:// or https://');
      return;
    }

    setVehicleError(null);
    Keyboard.dismiss();

    addVehicleMutation.mutate(
      {
        plateNo: cleanPlate,
        type: vehicleType,
        ...(makeModel.trim() ? { makeModel: makeModel.trim() } : {}),
        ...(color.trim() ? { color: color.trim() } : {}),
        ...(rcDocUrl.trim() ? { rcDocUrl: rcDocUrl.trim() } : {}),
      },
      {
        onSuccess: () => {
          setPlateNo('');
          setMakeModel('');
          setColor('');
          setRcDocUrl('');
          Alert.alert('Vehicle Added', `${cleanPlate} is now linked to your account.`);
        },
      }
    );
  };

  const handleDeleteVehicle = (id: string, plate: string) => {
    Alert.alert('Remove Vehicle', `Remove ${plate} from your account?`, [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          deleteVehicleMutation.mutate(id, {
            onError: (err) => Alert.alert('Cannot Remove', getErrorMessage(err)),
          });
        },
      },
    ]);
  };

  const handleSubmitKyc = () => {
    const ref = referenceNumber.trim();
    if (ref.length < 4) {
      setKycError('Enter a valid ID / reference number (min 4 characters)');
      return;
    }
    if (documentUrl.trim() && !/^https?:\/\/.+/.test(documentUrl.trim())) {
      setKycError('Document URL must start with http:// or https://');
      return;
    }

    setKycError(null);
    Keyboard.dismiss();

    submitKycMutation.mutate(
      {
        type: kycType,
        referenceNumber: ref,
        ...(documentUrl.trim() ? { documentUrl: documentUrl.trim() } : {}),
      },
      {
        onSuccess: () => {
          setReferenceNumber('');
          setDocumentUrl('');
          Alert.alert(
            'Submitted for Review',
            'Your document has been securely submitted (masked/encrypted) for verification.'
          );
        },
      }
    );
  };

  const vehicleApiError = addVehicleMutation.isError ? getErrorMessage(addVehicleMutation.error) : null;
  const kycApiError = submitKycMutation.isError ? getErrorMessage(submitKycMutation.error) : null;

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
            <Text style={styles.headerTitle}>Vehicles &amp; KYC</Text>
            <Text style={styles.headerSub}>Verify once for faster bookings &amp; payouts</Text>
          </View>
          <View style={styles.trustPill}>
            <Ionicons name="shield-checkmark" size={12} color={Palette.emerald400} />
            <Text style={styles.trustPillText}>{trustLevel.replace('_', ' ')}</Text>
          </View>
        </View>

        {/* Segmented Tabs */}
        <View style={styles.tabWrap}>
          <View style={styles.tabBar}>
            <Pressable
              onPress={() => setTab('VEHICLES')}
              style={[styles.tabBtn, tab === 'VEHICLES' && styles.tabBtnActive]}>
              <Ionicons
                name="car-outline"
                size={16}
                color={tab === 'VEHICLES' ? Palette.white : Palette.slate400}
              />
              <Text style={[styles.tabText, tab === 'VEHICLES' && styles.tabTextActive]}>
                My Vehicles ({vehicles.length})
              </Text>
            </Pressable>

            <Pressable
              onPress={() => setTab('KYC')}
              style={[styles.tabBtn, tab === 'KYC' && styles.tabBtnActiveKyc]}>
              <Ionicons
                name="document-text-outline"
                size={16}
                color={tab === 'KYC' ? Palette.white : Palette.slate400}
              />
              <Text style={[styles.tabText, tab === 'KYC' && styles.tabTextActive]}>
                KYC Docs ({kycRecords.length})
              </Text>
            </Pressable>
          </View>
        </View>

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}>
          <ScrollView
            contentContainerStyle={styles.scrollContent}
            keyboardShouldPersistTaps="handled"
            showsVerticalScrollIndicator={false}>
            {tab === 'VEHICLES' ? (
              <>
                {/* Existing Vehicles */}
                <Text style={styles.sectionTitle}>Registered Vehicles</Text>
                {vehiclesQuery.isLoading ? (
                  <ActivityIndicator color={Palette.indigo400} style={{ marginVertical: 16 }} />
                ) : vehicles.length === 0 ? (
                  <GradientCard style={styles.emptyCard}>
                    <Ionicons name="car-outline" size={28} color={Palette.spruce900} />
                    <Text style={styles.emptyText}>No vehicles added yet. Add one below to book spots.</Text>
                  </GradientCard>
                ) : (
                  <View style={styles.list}>
                    {vehicles.map((v) => (
                      <GradientCard key={v.id} style={styles.itemCard}>
                        <View style={styles.itemRow}>
                          <View style={styles.itemIcon}>
                            <Ionicons name="car-sport" size={20} color={Palette.spruce900} />
                          </View>
                          <View style={styles.flex}>
                            <View style={styles.plateRow}>
                              <Text style={styles.plateText}>{v.plateNo}</Text>
                              {v.verified ? (
                                <Ionicons name="checkmark-circle" size={16} color={Palette.emerald400} />
                              ) : null}
                            </View>
                            <Text style={styles.itemSub} numberOfLines={1}>
                              {v.type.replace('_', ' ')}
                              {v.makeModel ? ` • ${v.makeModel}` : ''}
                              {v.color ? ` • ${v.color}` : ''}
                            </Text>
                          </View>
                          <Pressable
                            onPress={() => handleDeleteVehicle(v.id, v.plateNo)}
                            style={styles.deleteBtn}>
                            <Ionicons name="trash-outline" size={18} color={Palette.rose500} />
                          </Pressable>
                        </View>
                      </GradientCard>
                    ))}
                  </View>
                )}

                {/* Add Vehicle Form */}
                <GradientCard style={styles.formCard}>
                  <Text style={styles.sectionTitle}>Add New Vehicle</Text>

                  <AppTextInput
                    label="Number Plate *"
                    placeholder="e.g. UP16AB1234"
                    autoCapitalize="characters"
                    leftIcon={<Ionicons name="card-outline" size={18} color={Palette.slate400} />}
                    value={plateNo}
                    onChangeText={(text) => {
                      setPlateNo(text.toUpperCase());
                      if (vehicleError) setVehicleError(null);
                    }}
                  />

                  <Text style={styles.fieldLabel}>Vehicle Type</Text>
                  <View style={styles.chipWrap}>
                    {VEHICLE_TYPE_OPTIONS.map((opt) => {
                      const active = vehicleType === opt.value;
                      return (
                        <Pressable
                          key={opt.value}
                          onPress={() => setVehicleType(opt.value)}
                          style={[styles.chip, active && styles.chipActive]}>
                          <Ionicons
                            name={opt.icon}
                            size={14}
                            color={active ? Palette.white : Palette.slate300}
                          />
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <View style={styles.row}>
                    <View style={styles.flex}>
                      <AppTextInput
                        label="Make & Model"
                        placeholder="Hyundai Verna"
                        value={makeModel}
                        onChangeText={setMakeModel}
                      />
                    </View>
                    <View style={styles.flex}>
                      <AppTextInput
                        label="Color"
                        placeholder="White"
                        value={color}
                        onChangeText={setColor}
                      />
                    </View>
                  </View>

                  <AppTextInput
                    label="RC Document URL (Optional)"
                    placeholder="https://example.com/rc.jpg"
                    autoCapitalize="none"
                    value={rcDocUrl}
                    onChangeText={setRcDocUrl}
                  />

                  {vehicleError || vehicleApiError ? (
                    <View style={styles.errorBanner}>
                      <Ionicons name="alert-circle" size={16} color={Palette.rose500} />
                      <Text style={styles.errorBannerText}>{vehicleError ?? vehicleApiError}</Text>
                    </View>
                  ) : null}

                  <GradientButton
                    title="Add Vehicle"
                    onPress={handleAddVehicle}
                    loading={addVehicleMutation.isPending}
                    leftIcon={<Ionicons name="add-circle-outline" size={20} color={Palette.white} />}
                  />
                </GradientCard>
              </>
            ) : (
              <>
                {/* Trust Level Info Banner — Obsidian Pine */}
                <LinearGradient
                  colors={Gradients.cardRail}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 1 }}
                  style={styles.trustBanner}>
                  <View style={styles.trustBannerRow}>
                    <Ionicons name="shield-checkmark" size={24} color={Palette.emerald400} />
                    <View style={styles.flex}>
                      <Text style={styles.trustBannerTitle}>
                        Current Trust Tier: {trustLevel.replace('_', ' ')}
                      </Text>
                      <Text style={styles.trustBannerSub}>
                        Add DL + vehicle for Verified • Complete 5 bookings for Trusted • Host ID +
                        active spot for Host Verified.
                      </Text>
                    </View>
                  </View>
                </LinearGradient>

                {/* Existing KYC Records */}
                <Text style={styles.sectionTitle}>Submitted Documents</Text>
                {kycQuery.isLoading ? (
                  <ActivityIndicator color={Palette.indigo400} style={{ marginVertical: 16 }} />
                ) : kycRecords.length === 0 ? (
                  <GradientCard style={styles.emptyCard}>
                    <Ionicons name="document-text-outline" size={28} color={Palette.spruce700} />
                    <Text style={styles.emptyText}>No KYC documents submitted yet.</Text>
                  </GradientCard>
                ) : (
                  <View style={styles.list}>
                    {kycRecords.map((doc) => {
                      const badge = STATUS_STYLE[doc.status] ?? STATUS_STYLE.PENDING;
                      return (
                        <GradientCard key={doc.id} style={styles.itemCard}>
                          <View style={styles.itemRow}>
                            <View style={styles.itemIcon}>
                              <Ionicons name="document-outline" size={20} color={Palette.spruce900} />
                            </View>
                            <View style={styles.flex}>
                              <Text style={styles.plateText}>{doc.type.replace(/_/g, ' ')}</Text>
                              <Text style={styles.itemSub}>
                                Ref: {doc.maskedNumber ?? 'Masked'}
                              </Text>
                              {doc.rejectionNote ? (
                                <Text style={styles.rejectNote}>Note: {doc.rejectionNote}</Text>
                              ) : null}
                            </View>
                            <View style={[styles.statusBadge, { backgroundColor: badge.bg }]}>
                              <Text style={[styles.statusText, { color: badge.color }]}>
                                {badge.label}
                              </Text>
                            </View>
                          </View>
                        </GradientCard>
                      );
                    })}
                  </View>
                )}

                {/* Submit KYC Form */}
                <GradientCard style={styles.formCard}>
                  <Text style={styles.sectionTitle}>Submit Verification Document</Text>

                  <Text style={styles.fieldLabel}>Document Type</Text>
                  <View style={styles.chipWrap}>
                    {KYC_TYPE_OPTIONS.map((opt) => {
                      const active = kycType === opt.value;
                      return (
                        <Pressable
                          key={opt.value}
                          onPress={() => setKycType(opt.value)}
                          style={[styles.chip, active && styles.chipActiveEmerald]}>
                          <Text style={[styles.chipText, active && styles.chipTextActive]}>
                            {opt.label}
                          </Text>
                        </Pressable>
                      );
                    })}
                  </View>

                  <AppTextInput
                    label="ID / Reference Number *"
                    placeholder={
                      kycType === 'AADHAAR' ? '12-digit Aadhaar (auto-masked)' : 'Enter document number'
                    }
                    autoCapitalize="characters"
                    leftIcon={<Ionicons name="lock-closed-outline" size={18} color={Palette.slate400} />}
                    value={referenceNumber}
                    onChangeText={(text) => {
                      setReferenceNumber(text);
                      if (kycError) setKycError(null);
                    }}
                  />

                  <Text style={styles.privacyHint}>
                    UIDAI &amp; DPDP safe: full Aadhaar numbers are never stored — only masked /
                    tokenized references.
                  </Text>

                  <AppTextInput
                    label="Document Photo / PDF URL (Optional)"
                    placeholder="https://example.com/id-doc.jpg"
                    autoCapitalize="none"
                    value={documentUrl}
                    onChangeText={setDocumentUrl}
                  />

                  {kycError || kycApiError ? (
                    <View style={styles.errorBanner}>
                      <Ionicons name="alert-circle" size={16} color={Palette.rose500} />
                      <Text style={styles.errorBannerText}>{kycError ?? kycApiError}</Text>
                    </View>
                  ) : null}

                  <GradientButton
                    title="Submit for Verification"
                    colors={Gradients.emerald}
                    loading={submitKycMutation.isPending}
                    onPress={handleSubmitKyc}
                    rightIcon={<Ionicons name="shield-checkmark" size={18} color={Palette.white} />}
                  />
                </GradientCard>
              </>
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
    gap: 10,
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
  },
  trustPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderRadius: Radii.full,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
  },
  trustPillText: {
    color: Palette.spruce700,
    fontSize: 10,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  tabWrap: {
    paddingHorizontal: Spacing.base,
    marginBottom: Spacing.md,
  },
  tabBar: {
    flexDirection: 'row',
    backgroundColor: Palette.surfaceMuted,
    borderRadius: Radii.lg,
    borderWidth: 1,
    borderColor: Palette.border,
    padding: 4,
    gap: 4,
  },
  tabBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    paddingVertical: 9,
    borderRadius: Radii.md,
  },
  tabBtnActive: {
    backgroundColor: Palette.spruce900,
  },
  tabBtnActiveKyc: {
    backgroundColor: Palette.spruce900,
  },
  tabText: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.xs,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  tabTextActive: {
    color: Palette.white,
  },
  scrollContent: {
    paddingHorizontal: Spacing.base,
    paddingBottom: Spacing['2xl'],
    gap: Spacing.md,
  },
  sectionTitle: {
    color: Palette.ink,
    fontSize: FontSizes.base,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  list: {
    gap: 10,
  },
  itemCard: {
    padding: Spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  itemIcon: {
    width: 42,
    height: 42,
    borderRadius: Radii.md,
    backgroundColor: Palette.spruce50,
    borderWidth: 1,
    borderColor: Palette.spruceBorder,
    alignItems: 'center',
    justifyContent: 'center',
  },
  plateRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  plateText: {
    color: Palette.ink,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.extrabold, fontFamily: FontFamilies.extrabold
  },
  itemSub: {
    color: Palette.inkMuted,
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  rejectNote: {
    color: Palette.red500,
    fontSize: FontSizes.xs,
    marginTop: 2,
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: Radii.md,
    backgroundColor: Palette.dangerSoft,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyCard: {
    alignItems: 'center',
    gap: 8,
    paddingVertical: Spacing.lg,
  },
  emptyText: {
    color: Palette.inkMuted,
    fontSize: FontSizes.xs,
    textAlign: 'center',
  },
  formCard: {
    gap: Spacing.md,
    padding: Spacing.base,
    marginTop: 4,
  },
  fieldLabel: {
    color: Palette.inkSecondary,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.semibold, fontFamily: FontFamilies.semibold
  },
  row: {
    flexDirection: 'row',
    gap: 10,
  },
  chipWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 8,
  },
  chip: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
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
  trustBanner: {
    borderRadius: Radii.xl,
    padding: Spacing.base,
    borderWidth: 1,
    borderColor: Palette.railBorder,
    overflow: 'hidden',
  },
  trustBannerRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
  },
  trustBannerTitle: {
    color: Palette.white,
    fontSize: FontSizes.sm,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  trustBannerSub: {
    color: '#D1D8D4',
    fontSize: FontSizes.xs,
    lineHeight: 17,
    marginTop: 3,
  },
  statusBadge: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: Radii.full,
  },
  statusText: {
    fontSize: 10,
    fontWeight: FontWeights.bold, fontFamily: FontFamilies.bold
  },
  privacyHint: {
    color: Palette.inkMuted,
    fontSize: 11,
    lineHeight: 16,
  },
  errorBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    backgroundColor: Palette.dangerSoft,
    borderWidth: 1,
    borderColor: Palette.dangerBorder,
    borderRadius: Radii.md,
    padding: 10,
  },
  errorBannerText: {
    flex: 1,
    color: Palette.red500,
    fontSize: FontSizes.xs,
  },
  pressed: {
    opacity: 0.8,
  },
});
