// T-C3.7a: React Native exports this file but writes no types for it (features/deadTouch.ios.ts, the one that asks for it).
declare module "react-native/Libraries/Core/RawEventEmitter" {
  const RawEventEmitter: {
    addListener(event: string, heard: (e: { eventName: string; nativeEvent?: Record<string, any> }) => void): { remove(): void };
  } | undefined;
  export default RawEventEmitter;
}
