import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Tabs } from "expo-router";
import { useWindowDimensions } from "react-native";

import { colors, palette } from "@/constants/theme";

export default function WebTabLayout() {
  const { width } = useWindowDimensions();
  const wide = width >= 900;
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: palette.accent,
        tabBarInactiveTintColor: String(colors.secondaryText),
        tabBarActiveBackgroundColor: String(colors.accentSurface),
        tabBarInactiveBackgroundColor: "transparent",
        tabBarPosition: wide ? "left" : "bottom",
        tabBarLabelPosition: wide ? "beside-icon" : "below-icon",
        tabBarStyle: wide
          ? { width: 220, paddingTop: 24, backgroundColor: String(colors.surface), borderRightColor: String(colors.border) }
          : { height: 66, paddingTop: 7, paddingBottom: 7, backgroundColor: String(colors.surface), borderTopColor: String(colors.border) },
        tabBarItemStyle: wide ? { maxHeight: 58 } : undefined,
        tabBarLabelStyle: { fontSize: 13, fontWeight: "600" },
      }}
    >
      <Tabs.Screen
        name="courses"
        options={{
          title: "Grades",
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="chart-bar" size={size ?? 24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="assignments"
        options={{
          title: "Assignments",
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="format-list-checks" size={size ?? 24} color={color} />,
        }}
      />
      <Tabs.Screen
        name="profile"
        options={{
          title: "Profile",
          tabBarIcon: ({ color, size }) => <MaterialCommunityIcons name="account-circle-outline" size={size ?? 24} color={color} />,
        }}
      />
    </Tabs>
  );
}
