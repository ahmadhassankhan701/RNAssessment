import React, { useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Image,
  FlatList,
  TextInput,
  TouchableOpacity,
  ActivityIndicator,
  RefreshControl,
  Alert,
  Keyboard,
} from "react-native";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { RouteProp, useRoute } from "@react-navigation/native";
import { api } from "../services/api";
import { formatDistanceToNow } from "date-fns";
import Toast from "react-native-toast-message";

type RootStackParamList = {
  FundraiserDetail: { fundraiserId: number };
};

type FundraiserDetailRouteProp = RouteProp<
  RootStackParamList,
  "FundraiserDetail"
>;

interface Fundraiser {
  id: number;
  title: string;
  description: string;
  goal: number;
  raised: number;
  imageUrl: string;
  createdAt: string;
  status: string;
}

export default function FundraiserDetailScreen() {
  const route = useRoute<FundraiserDetailRouteProp>();
  const { fundraiserId } = route.params;

  // Form State
  const [amount, setAmount] = useState("");
  const [donorName, setDonorName] = useState("");
  const [message, setMessage] = useState("");

  // --- Task 2: Data Fetching ---
  const {
    data,
    isLoading: isFundraiserLoading,
    error,
  } = useQuery({
    queryKey: ["fundraiser", fundraiserId],
    queryFn: () => api.getFundraiser(fundraiserId),
  });

  const fundraiser = data?.data;

  const queryClient = useQueryClient();
  const {
    data: donData,
    isLoading: isDonationsLoading,
    refetch: refetchDonations,
    isRefetching,
  } = useQuery({
    queryKey: ["donations", fundraiserId],
    queryFn: () => api.getDonations(fundraiserId),
  });
  const donationsData = donData?.data;
  // --- Task 1: Donation Mutation ---
  const donationMutation = useMutation({
    mutationFn: (payload: any) => api.createDonation(fundraiserId, payload),
    onSuccess: () => {
      // Refresh both fundraiser (for total raised) and donations list
      queryClient.invalidateQueries({ queryKey: ["fundraiser", fundraiserId] });
      queryClient.invalidateQueries({ queryKey: ["donations", fundraiserId] });

      // Beautiful Toast Call
      Toast.show({
        type: "success",
        text1: "Donation Successful! 🎉",
        text2: "Thank you for your incredible support.",
        position: "top",
        visibilityTime: 4000,
        autoHide: true,
        topOffset: 50,
      });

      // Clear Form
      setAmount("");
      setDonorName("");
      setMessage("");
      Keyboard.dismiss();
    },
    onError: () => {
      Alert.alert("", "");
      // Beautiful Toast Call
      Toast.show({
        type: "error",
        text1: "Error",
        text2: "Could not process donation. Please try again.",
        position: "top",
        visibilityTime: 4000,
        autoHide: true,
        topOffset: 50,
      });
    },
  });

  const handleSubmit = () => {
    const numericAmount = parseFloat(amount);

    // Validation
    if (isNaN(numericAmount) || numericAmount <= 0) {
      Toast.show({
        type: "error",
        text1: "Invalid Amount",
        text2: "Please enter a positive donation amount.",
        position: "top",
        visibilityTime: 4000,
        autoHide: true,
        topOffset: 50,
      });
      return;
    }
    if (!donorName.trim()) {
      Toast.show({
        type: "error",
        text1: "Name is required",
        text2: "Please enter your name.",
        position: "top",
        visibilityTime: 4000,
        autoHide: true,
        topOffset: 50,
      });
      return;
    }

    donationMutation.mutate({
      amount: numericAmount,
      donorName,
      message,
    });
  };
  if (isRefetching) {
    return (
      <View style={styles.centerContainer}>
        <Text>Loading...</Text>
      </View>
    );
  }

  if (error || !fundraiser) {
    return (
      <View style={styles.centerContainer}>
        <Text style={styles.errorText}>Error loading fundraiser</Text>
      </View>
    );
  }

  const progress = (fundraiser.raised / fundraiser.goal) * 100;

  return (
    <ScrollView
      style={styles.container}
      refreshControl={
        <RefreshControl
          refreshing={isRefetching}
          onRefresh={refetchDonations}
        />
      }
    >
      <Image source={{ uri: fundraiser.imageUrl }} style={styles.image} />
      <View style={styles.content}>
        <Text style={styles.title}>{fundraiser.title}</Text>
        <Text style={styles.description}>{fundraiser.description}</Text>

        <View style={styles.progressSection}>
          <View style={styles.progressBar}>
            <View
              style={[
                styles.progressFill,
                { width: `${Math.min(progress, 100)}%` },
              ]}
            />
          </View>
          <View style={styles.amountContainer}>
            <Text style={styles.raised}>
              ${fundraiser.raised.toLocaleString()}
            </Text>
            <Text style={styles.goal}>
              of ${fundraiser.goal.toLocaleString()} goal
            </Text>
          </View>
          <Text style={styles.percentage}>{Math.round(progress)}% funded</Text>
        </View>
        {/* TASK 1: DONATION FORM SECTION */}
        <View style={styles.formSection}>
          <Text style={styles.sectionTitle}>Make a Difference</Text>
          <TextInput
            style={styles.input}
            placeholder="Amount ($)"
            keyboardType="decimal-pad"
            value={amount}
            onChangeText={setAmount}
          />
          <TextInput
            style={styles.input}
            placeholder="Your Name"
            value={donorName}
            onChangeText={setDonorName}
          />
          <TextInput
            style={[styles.input, { height: 80 }]}
            placeholder="Message (optional)"
            multiline
            value={message}
            onChangeText={setMessage}
          />
          <TouchableOpacity
            style={styles.donateButton}
            // onPress={handleDonate}
            disabled={isRefetching}
          >
            {isDonationsLoading ? (
              <ActivityIndicator color="#fff" />
            ) : (
              <Text style={styles.buttonText} onPress={handleSubmit}>
                Donate Now
              </Text>
            )}
          </TouchableOpacity>
        </View>
        {/* TASK 2: RECENT DONATIONS SECTION */}
        <View style={styles.listSection}>
          <Text style={styles.sectionTitle}>Recent Donations</Text>
          {isDonationsLoading ? (
            <ActivityIndicator />
          ) : (
            <View>
              {donationsData.length > 0 ? (
                donationsData?.map((item: any) => {
                  return (
                    <View
                      key={item.id || item.createdAt}
                      style={styles.donationItem}
                    >
                      <View style={styles.donationHeader}>
                        <Text style={styles.donorName}>{item.donorName}</Text>
                        <Text style={styles.donationAmount}>
                          ${item.amount.toLocaleString()}
                        </Text>
                      </View>
                      {item.message ? (
                        <Text style={styles.donationMessage}>
                          {item.message}
                        </Text>
                      ) : null}
                      <Text style={styles.timestamp}>
                        {formatDistanceToNow(new Date(item.createdAt), {
                          addSuffix: true,
                        })}
                      </Text>
                    </View>
                  );
                })
              ) : (
                <Text style={styles.description}>
                  No Donations yet. Be the first one!
                </Text>
              )}
            </View>
          )}
        </View>
      </View>
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "#f5f5f5",
  },
  image: {
    width: "100%",
    height: 300,
    backgroundColor: "#e0e0e0",
  },
  content: {
    padding: 16,
  },
  title: {
    fontSize: 28,
    fontWeight: "bold",
    marginBottom: 12,
    color: "#333",
  },
  description: {
    fontSize: 16,
    color: "#666",
    marginBottom: 24,
    lineHeight: 24,
  },
  progressSection: {
    backgroundColor: "#fff",
    padding: 16,
    borderRadius: 12,
    marginBottom: 16,
  },
  progressBar: {
    height: 12,
    backgroundColor: "#e0e0e0",
    borderRadius: 6,
    overflow: "hidden",
    marginBottom: 12,
  },
  progressFill: {
    height: "100%",
    backgroundColor: "#4CAF50",
  },
  amountContainer: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 8,
  },
  raised: {
    fontSize: 24,
    fontWeight: "bold",
    color: "#4CAF50",
  },
  goal: {
    fontSize: 16,
    color: "#666",
  },
  percentage: {
    fontSize: 14,
    color: "#999",
    textAlign: "center",
  },
  centerContainer: {
    flex: 1,
    justifyContent: "center",
    alignItems: "center",
  },
  errorText: {
    color: "#d32f2f",
    fontSize: 16,
  },
  listContent: { paddingBottom: 40 },
  headerSection: { padding: 16 },
  sectionTitle: {
    fontSize: 20,
    fontWeight: "bold",
    marginVertical: 12,
    color: "#333",
  },
  formContainer: {
    backgroundColor: "#f9f9f9",
    padding: 16,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: "#eee",
    marginBottom: 20,
  },
  input: {
    backgroundColor: "#fff",
    borderWidth: 1,
    borderColor: "#ddd",
    borderRadius: 8,
    padding: 12,
    marginBottom: 12,
    fontSize: 16,
  },
  textArea: { height: 80, textAlignVertical: "top" },
  submitButton: {
    backgroundColor: "#2ecc71",
    padding: 16,
    borderRadius: 8,
    alignItems: "center",
    marginTop: 8,
  },
  buttonDisabled: { backgroundColor: "#95a5a6" },
  buttonText: { color: "#fff", fontSize: 18, fontWeight: "bold" },
  donationItem: {
    padding: 16,
    borderBottomWidth: 1,
    borderBottomColor: "#eee",
    backgroundColor: "#fff",
    marginBottom: 10,
    borderRadius: 12,
  },
  donationHeader: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 4,
  },
  donorName: { fontWeight: "bold", fontSize: 16 },
  donationAmount: { fontWeight: "bold", color: "#2ecc71", fontSize: 16 },
  donationMessage: { color: "#666", marginVertical: 4, fontStyle: "italic" },
  timestamp: { fontSize: 12, color: "#999", marginTop: 4 },
  emptyText: { textAlign: "center", color: "#999", marginTop: 20 },
  /* Task 1: Form Styles */
  formSection: {
    backgroundColor: "#FFFFFF",
    marginVertical: 16,
    padding: 20,
    borderRadius: 16,
    // Shadow for depth
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.1,
    shadowRadius: 12,
    elevation: 4,
  },
  donateButton: {
    backgroundColor: "#38A169", // Success green
    borderRadius: 12,
    paddingVertical: 16,
    alignItems: "center",
    marginTop: 8,
  },
  /* Task 2: List Styles */
  listSection: {
    paddingHorizontal: 0,
    paddingBottom: 40,
    paddingTop: 20,
  },
  donationCard: {
    backgroundColor: "#FFFFFF",
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    borderLeftWidth: 4,
    borderLeftColor: "#38A169", // Visual accent
  },
  donationRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginBottom: 6,
  },
  donorNameText: {
    fontSize: 16,
    fontWeight: "600",
    color: "#2D3748",
  },
  amountText: {
    fontSize: 16,
    fontWeight: "700",
    color: "#2F855A",
  },
  messageText: {
    fontSize: 14,
    color: "#4A5568",
    fontStyle: "italic",
    marginVertical: 4,
  },
  timeText: {
    fontSize: 12,
    color: "#A0AEC0",
    marginTop: 4,
  },
});
