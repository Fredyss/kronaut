const ADDRESS = /^(?:\d+(?:\.\d+){3}|\[.*\])$/;

export function browserHasPasskeys(): boolean {
  return typeof PublicKeyCredential === 'function';
}

// Browsers make and use passkeys only for a host name, never for an IP address.
export function passkeysWorkHere(): boolean {
  return browserHasPasskeys() && !ADDRESS.test(location.hostname);
}
