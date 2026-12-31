// S-821: React Native exports this file but writes no types for it (services/crashGate.native.ts, the one that asks for it).
declare module "react-native/Libraries/Core/ExceptionsManager" {
  const ExceptionsManager: { handleException?: (error: unknown, isFatal?: boolean) => void } | undefined;
  export default ExceptionsManager;
}
