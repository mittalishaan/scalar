import { DynamicColorIOS, Platform } from "react-native";
import MaterialCommunityIcons from "@expo/vector-icons/MaterialCommunityIcons";
import { Icon, Label, NativeTabs, VectorIcon } from "expo-router/unstable-native-tabs";

import { palette } from "@/constants/theme";

export default function TabLayout() {
  const tintColor = Platform.OS === "ios" ? DynamicColorIOS({ light: palette.accent, dark: "#AEB7FF" }) : palette.accent;
  return (
    <NativeTabs tintColor={tintColor} disableTransparentOnScrollEdge>
      <NativeTabs.Trigger name="courses">
        <Icon
          sf={{ default: "chart.bar", selected: "chart.bar.fill" }}
          androidSrc={<VectorIcon family={MaterialCommunityIcons} name="chart-bar" />}
        />
        <Label>Grades</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="assignments">
        <Icon
          sf={{ default: "checklist", selected: "checklist.checked" }}
          androidSrc={<VectorIcon family={MaterialCommunityIcons} name="format-list-checks" />}
        />
        <Label>Assignments</Label>
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="profile">
        <Icon
          sf={{ default: "person.crop.circle", selected: "person.crop.circle.fill" }}
          androidSrc={<VectorIcon family={MaterialCommunityIcons} name="account-circle-outline" />}
        />
        <Label>Profile</Label>
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
