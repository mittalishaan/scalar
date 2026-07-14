const { expo } = require("./app.json");

const baseUrl = process.env.EXPO_BASE_URL?.trim();

module.exports = {
  expo: {
    ...expo,
    experiments: {
      ...expo.experiments,
      ...(baseUrl ? { baseUrl } : {}),
    },
  },
};
