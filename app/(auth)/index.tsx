import { useCameraPermissions } from 'expo-camera'; // <--- NEW
import * as Linking from 'expo-linking';
import * as Location from 'expo-location'; // <--- NEW
import * as WebBrowser from 'expo-web-browser';
import React, { useEffect, useState } from 'react';
import { Controller, useForm } from 'react-hook-form';
import { Alert, ImageBackground, ScrollView, StyleSheet, View } from 'react-native';
import { Button, Checkbox, Modal, Portal, SegmentedButtons, Text, TextInput } from 'react-native-paper';
import { useSession } from '../../context/ctx';
import { fetchIAs, loginUser, registerUser } from '../../services/api';

const API_BASE_URL = 'http://192.168.1.192:3000/api'; // UPDATE THIS IP

WebBrowser.maybeCompleteAuthSession();

type IA = { id: string; name: string; };

export default function LandingScreen() {
  const { signIn } = useSession();
  const [visible, setVisible] = useState(false);
  const [registerVisible, setRegisterVisible] = useState(false);
  const [regType, setRegType] = useState('ia');
  const [iaList, setIaList] = useState<IA[]>([]);
  const [loading, setLoading] = useState(false);

  // --- NEW: Permissions Hooks ---
  const [cameraPermission, requestCameraPermission] = useCameraPermissions();
  const [locationStatus, requestLocationPermission] = Location.useForegroundPermissions();

  // --- NEW: Ask Permissions on Mount ---
  useEffect(() => {
    (async () => {
      // 1. Camera
      if (!cameraPermission?.granted) {
        await requestCameraPermission();
      }
      // 2. Location
      if (!locationStatus?.granted) {
        await requestLocationPermission();
      }
    })();
  }, [cameraPermission, locationStatus]);

  // Forms
  const { control: loginControl, handleSubmit: handleLoginSubmit } = useForm();
  const { control: regControl, handleSubmit: handleRegSubmit } = useForm();

  // Load IAs
  useEffect(() => {
    if (registerVisible && regType === 'ia') {
      fetchIAs().then(res => setIaList(res.data || [])).catch(err => console.error(err));
    }
  }, [registerVisible, regType]);

  // ... (Keep existing showModal, hideModal, onLogin, handleSocialLogin, onRegister functions exactly the same) ...
  const showModal = () => setVisible(true);
  const hideModal = () => setVisible(false);
  const showRegister = () => { hideModal(); setRegisterVisible(true); };
  const hideRegister = () => setRegisterVisible(false);

  const onLogin = async (data: any) => {
    try {
      setLoading(true);
      const res = await loginUser(data.email, data.password);
      signIn(res.data.token); 
    } catch (error) {
      Alert.alert("Login Failed", "Invalid credentials");
    } finally {
      setLoading(false);
    }
  };

  const handleSocialLogin = async (provider: string) => {
    try {
      const result = await WebBrowser.openAuthSessionAsync(
        `${API_BASE_URL}/auth/${provider}`,
        Linking.createURL('/')
      );
      if (result.type === 'success' && result.url) {
        const urlParams = new URLSearchParams(result.url.split('?')[1]);
        const token = urlParams.get('token');
        if (token) signIn(token);
      }
    } catch (error) {
      Alert.alert("Error", "Social login failed");
    }
  };

  const onRegister = async (data: any) => {
    if (data.password !== data.confirmPassword) {
      Alert.alert("Error", "Passwords do not match");
      return;
    }

    try {
      setLoading(true);

      // 1. Prepare the data payload
      const payload = {
        email: data.email,
        password: data.password,
        first_name: data.firstName,
        last_name: data.lastName,
        role: regType === 'nia' ? 'nia_field_officer' : 'ia_member',
        // Only add address/ia_id if it is an IA member
        ...(regType === 'ia' && {
          address: data.address,
          // assuming you will add an IA ID selection later,
          // for now we can omit it or send a dummy if your DB requires it
        })
      };

      // 2. Call the API (Make sure this function is imported!)
      await registerUser(payload);

      Alert.alert("Success", "Account created! Please sign in.");
      hideRegister();
      showModal();

    } catch (error: any) {
      // Log the error to see what went wrong (e.g., email already exists)
      console.error(error.response?.data || error);
      Alert.alert("Registration Failed", error.response?.data?.message || "Server error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={{flex: 1}}>
       <ImageBackground 
        source={require('../../assets/images/background-image.png')} 
        style={styles.background}
        resizeMode="cover"
      >
        <View style={styles.overlay}>
            <Text variant="displayMedium" style={{color: '#4CAF50', fontWeight: 'bold'}}>IrriGIS</Text>
            <Text variant="headlineSmall" style={{color: '#388E3C', marginBottom: 50}}>Mobile</Text>
            
            <Button mode="contained" onPress={showModal} buttonColor="#4CAF50" contentStyle={{ height: 50 }}>
              Get Started
            </Button>
            
            {/* Optional: Show status text if permissions are missing */}
            {(!cameraPermission?.granted || !locationStatus?.granted) && (
              <Text style={{color: 'red', marginTop: 10, backgroundColor: 'rgba(255,255,255,0.8)', padding: 5}}>
                Permissions required for full functionality
              </Text>
            )}
        </View>
      </ImageBackground>

      {/* Login Portal */}
      <Portal>
        <Modal visible={visible} onDismiss={hideModal} contentContainerStyle={styles.modalContainer}>
          <Text variant="headlineSmall" style={styles.header}>Sign In</Text>
          <Controller control={loginControl} name="email" render={({ field: { onChange, value } }) => (
              <TextInput label="Email" value={value} onChangeText={onChange} mode="outlined" style={styles.input} />
            )}/>
          <Controller control={loginControl} name="password" render={({ field: { onChange, value } }) => (
              <TextInput label="Password" value={value} onChangeText={onChange} secureTextEntry mode="outlined" style={styles.input} />
            )}/>
          <Button mode="contained" onPress={handleLoginSubmit(onLogin)} loading={loading} style={styles.btn}>Sign In</Button>
          <View style={styles.divider}><Text>OR</Text></View>
          <Button icon="google" mode="outlined" onPress={() => handleSocialLogin('google')} style={styles.socialBtn}>Google</Button>
          <Button icon="facebook" mode="outlined" onPress={() => handleSocialLogin('facebook')} style={styles.socialBtn}>Facebook</Button>
          <Button onPress={showRegister} style={{marginTop: 20}}>Register</Button>
        </Modal>
      </Portal>

      {/* Register Portal */}
      <Portal>
         <Modal visible={registerVisible} onDismiss={hideRegister} contentContainerStyle={styles.modalContainer}>
            <ScrollView contentContainerStyle={{paddingBottom: 20}}>
            <Text variant="headlineSmall" style={styles.header}>Register</Text>
            <SegmentedButtons
              value={regType}
              onValueChange={setRegType}
              buttons={[{ value: 'ia', label: 'IA Register' }, { value: 'nia', label: 'NIA Register' }]}
              style={{marginBottom: 15}}
            />
            {/* ... Keep the rest of your register form exactly the same ... */}
            <Controller control={regControl} name="firstName" render={({ field: { onChange, value } }) => (
                <TextInput label="First Name" value={value} onChangeText={onChange} mode="outlined" style={styles.input} />
            )}/>
            <Controller control={regControl} name="lastName" render={({ field: { onChange, value } }) => (
                <TextInput label="Last Name" value={value} onChangeText={onChange} mode="outlined" style={styles.input} />
            )}/>
            <Controller control={regControl} name="email" render={({ field: { onChange, value } }) => (
                <TextInput label="Email" value={value} onChangeText={onChange} mode="outlined" style={styles.input} />
            )}/>
            {regType === 'ia' && (
              <>
                <Controller control={regControl} name="address" render={({ field: { onChange, value } }) => (
                    <TextInput label="Address" value={value} onChangeText={onChange} mode="outlined" style={styles.input} />
                )}/>
                <Text style={{marginTop: 10, color: '#666'}}>Irrigators Association</Text>
                <View style={styles.iaList}>
                  {iaList.map((ia) => (
                    <Button key={ia.id} mode="outlined" compact onPress={() => Alert.alert("Selected", ia.name)}>
                      {ia.name}
                    </Button>
                  ))}
                </View>
                <View style={styles.checkboxRow}>
                   <Checkbox status="checked" />
                   <Text>I confirm I am a member of this IA</Text>
                </View>
              </>
            )}
            <Controller control={regControl} name="password" render={({ field: { onChange, value } }) => (
                <TextInput label="Password" value={value} onChangeText={onChange} secureTextEntry mode="outlined" style={styles.input} />
            )}/>
            <Controller control={regControl} name="confirmPassword" render={({ field: { onChange, value } }) => (
                <TextInput label="Confirm Password" value={value} onChangeText={onChange} secureTextEntry mode="outlined" style={styles.input} />
            )}/>
            <Button mode="contained" onPress={handleRegSubmit(onRegister)} style={styles.btn}>Sign Up</Button>
            <Button onPress={hideRegister}>Cancel</Button>
            </ScrollView>
         </Modal>
      </Portal>
    </View>
  );
}

const styles = StyleSheet.create({
  background: { flex: 1, justifyContent: 'center' },
  overlay: { flex: 1, backgroundColor: 'rgba(255,255,255,0.7)', alignItems: 'center', justifyContent: 'center' },
  modalContainer: { backgroundColor: 'white', padding: 20, margin: 20, borderRadius: 10, maxHeight: '80%' },
  header: { textAlign: 'center', marginBottom: 20, fontWeight: 'bold', color: '#388E3C' },
  input: { marginBottom: 10, backgroundColor: 'white' },
  btn: { marginTop: 10, backgroundColor: '#4CAF50' },
  divider: { alignItems: 'center', marginVertical: 15 },
  socialBtn: { marginBottom: 10, borderColor: '#ccc' },
  checkboxRow: { flexDirection: 'row', alignItems: 'center', marginVertical: 10 },
  iaList: { flexDirection: 'row', flexWrap: 'wrap', gap: 5, marginVertical: 5 }
});