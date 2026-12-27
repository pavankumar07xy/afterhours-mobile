import { getEntranceAnimation } from '../../lib/entrance-animation';
import React, { useState } from "react";
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import Animated, { FadeInDown, FadeInUp } from "react-native-reanimated";

import OptionChips from "../../components/booking/OptionChips";
import { supabase, isSupabaseConfigured } from "../../lib/supabase";
import { theme } from "../../constants/theme";
import { parseBookingTime } from "../../lib/booking-time";

const SERVICE_OPTIONS = ["Branding", "Content", "Marketing", "Websites"] as const;
const CONTACT_OPTIONS = ["Email", "Phone", "WhatsApp"] as const;

type FieldProps = {
  label: string;
  value: string;
  onChangeText: (text: string) => void;
  placeholder: string;
  required?: boolean;
  multiline?: boolean;
  keyboardType?: "default" | "email-address" | "phone-pad";
  error?: string;
};

function FormField({
  label,
  value,
  onChangeText,
  placeholder,
  required = false,
  multiline = false,
  keyboardType = "default",
  error,
}: FieldProps) {
  return (
    <View style={styles.field}>
      <Text style={styles.label}>
        {label}
        {required && <Text style={styles.required}> *</Text>}
      </Text>

      <TextInput
        style={[styles.input, multiline && styles.textArea, error && styles.inputError]}
        value={value}
        onChangeText={onChangeText}
        placeholder={placeholder}
        placeholderTextColor="#777777"
        keyboardType={keyboardType}
        multiline={multiline}
        numberOfLines={multiline ? 5 : 1}
        textAlignVertical={multiline ? "top" : "center"}
        autoCapitalize={keyboardType === "email-address" ? "none" : "sentences"}
        autoCorrect={keyboardType !== "email-address"}
        maxLength={multiline ? 2000 : 150}
        accessibilityLabel={`${label}${required ? ", required" : ""}`}
      />

      {error ? <Text style={styles.error}>{error}</Text> : null}
    </View>
  );
}

export default function BookScreen() {
  const insets = useSafeAreaInsets();
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [business, setBusiness] = useState("");
  const [service, setService] = useState("");

  const [contact, setContact] = useState<string>("Email");
  const [description, setDescription] = useState("");
  const [bookingDate, setBookingDate] = useState("");
  const [bookingTime, setBookingTime] = useState("");
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const validate = () => {
    const nextErrors: Record<string, string> = {};

    if (name.trim().length < 2) {
      nextErrors.name = "Enter your full name.";
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      nextErrors.email = "Enter a valid email address.";
    }

    const digits = phone.replace(/\D/g, "");
    if (phone.trim() && (digits.length < 10 || digits.length > 15)) {
      nextErrors.phone = "Enter a valid phone number.";
    }

    if (!service) {
      nextErrors.service = "Select a service.";
    }

    if ((contact === "Phone" || contact === "WhatsApp") && !phone.trim()) {
      nextErrors.phone = "Phone number is required for this contact method.";
    }

    if (description.trim().length < 15) {
      nextErrors.description = "Describe your project in at least 15 characters.";
    }

    const appointment = parseBookingTime(bookingDate.trim(), bookingTime.trim());
    if (!appointment) {
      nextErrors.bookingTime = "Enter a valid date (YYYY-MM-DD) and time (HH:MM, 24-hour).";
    } else if (appointment.getTime() <= Date.now()) {
      nextErrors.bookingTime = "Choose a future date and time in IST.";
    }

    setErrors(nextErrors);
    return Object.keys(nextErrors).length === 0;
  };

  const submitEnquiry = async () => {
    if (loading || submitted || !validate()) return;

    if (!supabase) {
      Alert.alert(
        "Setup required",
        "Configure your Supabase connection before sending enquiries."
      );
      return;
    }

    setLoading(true);

    try {
      const {
        data: { user },
        error: authError,
      } = await supabase.auth.getUser();

      if (authError && authError.name !== 'AuthSessionMissingError') {
        throw authError;
      }

      const { error } = await supabase.from("project_enquiries").insert({
        full_name: name.trim(),
        email: email.trim().toLowerCase(),
        phone: phone.trim() || null,
        business_name: business.trim() || null,
        service,
        budget: "Not sure yet",
        preferred_contact: contact,
        preferred_booking_at: parseBookingTime(bookingDate.trim(), bookingTime.trim())!.toISOString(),
        project_description: description.trim(),
        ...(user ? { user_id: user.id } : {}),
      });

      if (error) throw error;

      setSubmitted(true);
    } catch (error: unknown) {
      console.error("Enquiry submission failed:", error);
      Alert.alert(
        "Unable to send enquiry",
        "Please try again. Your enquiry has not been confirmed."
      );
    } finally {
      setLoading(false);
    }
  };

  const resetForm = () => {
    setName("");
    setEmail("");
    setPhone("");
    setBusiness("");
    setService("");

    setContact("Email");
    setDescription("");
    setBookingDate("");
    setBookingTime("");
    setErrors({});
    setSubmitted(false);
  };

  if (submitted) {
    return (
      <View style={[styles.successScreen, { paddingTop: insets.top }]}>
        <View style={styles.successIcon}>
          <Ionicons name="checkmark" size={38} color="#FFFFFF" />
        </View>

        <Text style={styles.successTitle}>Enquiry received!</Text>
        <Text style={styles.successDescription}>
          Your project enquiry has been submitted. Our team can now review your
          request.
        </Text>

        <Pressable
          style={styles.submitButton}
          onPress={resetForm}
          accessibilityRole="button"
        >
          <Text style={styles.submitText}>SEND ANOTHER ENQUIRY</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <KeyboardAvoidingView
      style={styles.container}
      behavior={Platform.OS === "ios" ? "padding" : undefined}
    >
      <ScrollView
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingTop: insets.top + 16,
          paddingBottom: 55,
        }}
      >
        <Animated.View
          entering={getEntranceAnimation(FadeInDown.duration(600))}
          style={styles.header}
        >
          <Text style={styles.eyebrow}>AFTER HOURS / START A PROJECT</Text>
          <Text style={styles.heading}>
            Let&apos;s make{"\n"}
            something <Text style={styles.redText}>great.</Text>
          </Text>
          <Text style={styles.subtitle}>
            Tell us about your idea. We&apos;ll take it from there.
          </Text>
        </Animated.View>

        <Animated.View
          entering={getEntranceAnimation(FadeInDown.delay(100).duration(550))}
          style={styles.hero}
        >
          <Ionicons name="sparkles-outline" size={28} color="#FFFFFF" />
          <Text style={styles.heroTitle}>
            Every great brand starts with a conversation.
          </Text>
          <Text style={styles.heroSubtitle}>BRANDING · CREATIVE · DIGITAL</Text>
        </Animated.View>

        <Animated.View
          entering={getEntranceAnimation(FadeInUp.delay(150).duration(600))}
          style={styles.formCard}
        >
          <Text style={styles.formTitle}>Tell us about your project</Text>
          <Text style={styles.formSubtitle}>Fields marked * are required.</Text>

          <FormField
            label="Full name"
            required
            value={name}
            onChangeText={setName}
            placeholder="Your full name"
            error={errors.name}
          />
          <FormField
            label="Email address"
            required
            value={email}
            onChangeText={setEmail}
            placeholder="you@example.com"
            keyboardType="email-address"
            error={errors.email}
          />
          <FormField
            label="Phone number"
            value={phone}
            onChangeText={setPhone}
            placeholder="+91 98765 43210"
            keyboardType="phone-pad"
            error={errors.phone}
          />
          <FormField
            label="Business / brand name"
            value={business}
            onChangeText={setBusiness}
            placeholder="Your business name"
          />

          <View style={styles.field}>
            <Text style={styles.label}>
              What do you need?<Text style={styles.required}> *</Text>
            </Text>
            <OptionChips
              options={SERVICE_OPTIONS}
              value={service}
              onChange={setService}
            />
            {errors.service ? (
              <Text style={styles.error}>{errors.service}</Text>
            ) : null}
          </View>

          <View style={styles.field}>
            <Text style={styles.label}>
              Preferred contact method<Text style={styles.required}> *</Text>
            </Text>
            <OptionChips
              options={CONTACT_OPTIONS}
              value={contact}
              onChange={setContact}
            />
          </View>

          <FormField
            label="Preferred booking date (IST)"
            required
            value={bookingDate}
            onChangeText={setBookingDate}
            placeholder="YYYY-MM-DD"
          />
          <FormField
            label="Preferred booking time (IST, 24-hour)"
            required
            value={bookingTime}
            onChangeText={setBookingTime}
            placeholder="HH:MM, for example 14:30"
            error={errors.bookingTime}
          />
          <Text style={styles.subtitle}>All times are India Standard Time. Our team will confirm availability.</Text>

          <FormField
            label="Tell us about your project"
            required
            value={description}
            onChangeText={setDescription}
            placeholder="Tell us what you're planning, your goals, and what you need help with..."
            multiline
            error={errors.description}
          />

          <Pressable
            style={[
              styles.submitButton,
              (loading || !isSupabaseConfigured) && styles.disabledButton,
            ]}
            onPress={submitEnquiry}
            disabled={loading || !isSupabaseConfigured}
            accessibilityRole="button"
            accessibilityState={{
              disabled: loading || !isSupabaseConfigured,
              busy: loading,
            }}
          >
            {loading ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <>
                <Text style={styles.submitText}>SEND ENQUIRY</Text>
                <Ionicons name="arrow-forward" size={20} color="#FFFFFF" />
              </>
            )}
          </Pressable>

          {!isSupabaseConfigured ? (
            <Text style={styles.setupNote}>
              Connect Supabase to enable submissions.
            </Text>
          ) : null}

          <View style={styles.privacyRow}>
            <Ionicons name="lock-closed-outline" size={13} color="#999999" />
            <Text style={styles.privacyText}>
              Your information is used to respond to your project enquiry.
            </Text>
          </View>
        </Animated.View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "transparent",
  },
  header: {
    paddingHorizontal: 20,
    paddingBottom: 26,
  },
  eyebrow: {
    color: theme.colors.primary,
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.4,
  },
  heading: {
    color: "#FFFFFF",
    fontSize: 37,
    lineHeight: 46,
    fontWeight: "900",
    marginTop: 14,
    letterSpacing: -1,
  },
  redText: {
    color: theme.colors.primary,
  },
  subtitle: {
    color: theme.colors.secondary,
    fontSize: 14,
    lineHeight: 23,
    marginTop: 12,
  },
  hero: {
    marginHorizontal: 18,
    backgroundColor: "#BE002C",
    padding: 24,
    borderRadius: 20,
    gap: 14,
  },
  heroTitle: {
    color: "#FFFFFF",
    fontSize: 25,
    lineHeight: 33,
    fontWeight: "900",
  },
  heroSubtitle: {
    color: "#FFE0E7",
    fontSize: 10,
    fontWeight: "800",
    letterSpacing: 1.3,
  },
  formCard: {
    marginHorizontal: 18,
    marginTop: 22,
    padding: 18,
    backgroundColor: "#191919",
    borderRadius: 20,
  },
  formTitle: {
    color: "#FFFFFF",
    fontSize: 21,
    fontWeight: "800",
  },
  formSubtitle: {
    color: "#AAAAAA",
    fontSize: 12,
    marginTop: 8,
    marginBottom: 24,
  },
  field: {
    marginBottom: 22,
  },
  label: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "700",
    marginBottom: 11,
  },
  required: {
    color: theme.colors.primary,
  },
  input: {
    backgroundColor: "#292929",
    borderWidth: 1,
    borderColor: "#404040",
    borderRadius: 12,
    minHeight: 53,
    paddingHorizontal: 15,
    color: "#FFFFFF",
    fontSize: 14,
  },
  inputError: {
    borderColor: theme.colors.primary,
  },
  textArea: {
    minHeight: 130,
    paddingTop: 15,
  },
  error: {
    color: "#FF647F",
    fontSize: 11,
    marginTop: 7,
  },
  submitButton: {
    backgroundColor: theme.colors.primary,
    minHeight: 56,
    borderRadius: 12,
    paddingHorizontal: 17,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  disabledButton: {
    opacity: 0.5,
  },
  submitText: {
    color: "#FFFFFF",
    fontSize: 13,
    fontWeight: "900",
    letterSpacing: 1,
  },
  setupNote: {
    color: "#AAAAAA",
    fontSize: 11,
    marginTop: 12,
    textAlign: "center",
  },
  privacyRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 7,
    marginTop: 18,
  },
  privacyText: {
    color: "#999999",
    fontSize: 10,
    flexShrink: 1,
    textAlign: "center",
  },
  successScreen: {
    flex: 1,
    backgroundColor: "transparent",
    justifyContent: "center",
    alignItems: "center",
    paddingHorizontal: 25,
    gap: 20,
  },
  successIcon: {
    width: 75,
    height: 75,
    borderRadius: 38,
    backgroundColor: theme.colors.primary,
    justifyContent: "center",
    alignItems: "center",
  },
  successTitle: {
    color: "#FFFFFF",
    fontSize: 30,
    fontWeight: "900",
    textAlign: "center",
  },
  successDescription: {
    color: theme.colors.secondary,
    fontSize: 14,
    lineHeight: 23,
    textAlign: "center",
  },
});

