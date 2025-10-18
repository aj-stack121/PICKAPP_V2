// App.js
import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { AuthProvider, useAuth } from './context/AuthContext';
import AuthScreen from './screens/auth/AuthScreen';
import ParentDashboard from './screens/parent/ParentDashboard';
import StaffDashboard from './screens/staff/StaffDashboard';
import AdminDashboard from './screens/admin/AdminDashboard';

const Stack = createNativeStackNavigator();

function Root() {
  const { state } = useAuth();
  if (state.isLoading) return null;
  return (
    <Stack.Navigator screenOptions={{ headerShown: false }}>
      {state.userToken == null ? (
        <Stack.Screen name="Auth" component={AuthScreen} />
      ) : state.userRole === 'parent' ? (
        <Stack.Screen name="ParentApp" component={ParentDashboard} />
      ) : state.userRole === 'staff' ? (
        <Stack.Screen name="StaffApp" component={StaffDashboard} />
      ) : (
        <Stack.Screen name="AdminApp" component={AdminDashboard} />
      )}
    </Stack.Navigator>
  );
}

export default function App() {
  return (
    <AuthProvider>
      <NavigationContainer>
        <Root />
      </NavigationContainer>
    </AuthProvider>
  );
}
