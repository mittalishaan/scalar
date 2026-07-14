# Private Canvas testing

This preliminary Scalar build uses temporary Canvas personal access tokens. Use only an account and device you control.

## Configure the mode

Set the following in `.env`:

```env
EXPO_PUBLIC_CANVAS_DATA_MODE=personal-access-token
```

This is also the default when the variable is omitted. If Firebase is not configured, choose **Continue for private testing** on the Scalar sign-in screen. That creates a stable device-local Scalar session; it does not load mock Canvas courses or grades.

Do not add a Canvas token to `.env`, source code, test fixtures, build settings, or EAS secrets. Enter it only in Scalar’s secure token screen on the device.

## Generate a short-lived token

1. In Scalar, select your supported institution.
2. Tap **Open Canvas Access Token Settings**.
3. Sign in to Canvas in the browser.
4. Open **Account → Settings**.
5. Find **Approved Integrations** and select **New Access Token**.
6. Use a name such as **Scalar Prototype**.
7. Choose a short expiration date appropriate for the test.
8. Generate and copy the token. Canvas displays the full value only once.
9. Return to Scalar and paste it into the masked field.
10. Scalar validates it with `GET /api/v1/users/self` and then clears the in-memory input.

Scalar does not request your Canvas password. The token remains in operating-system secure storage on that device. Disconnect the institution in Profile when testing is complete; this removes the token and locally cached institution data.

## Supported institutions

- West Valley College — `https://wvm.instructure.com`
- Foothill College — `https://foothillcollege.instructure.com`
- San José City College — `https://sjeccd.instructure.com`

Scalar rejects non-allowlisted Canvas origins in this preliminary build.
