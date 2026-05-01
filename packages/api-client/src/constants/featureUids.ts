/** Known feature UUIDs from the Veyon Web API documentation. */
export const FeatureUid = {
  ScreenLock: 'ccb535a2-1d24-4cc1-a709-8b47d2b2ac79',
  InputDevicesLock: 'e4a77879-e544-4fec-bc18-e534f33b934c',
  UserLogin: '7310707d-3918-460d-a949-65bd152cb958',
  UserLogoff: '7311d43d-ab53-439e-a03a-8cb25f7ed526',
  Reboot: '4f7d98f0-395a-4fff-b968-e49b8d0f748c',
  PowerDown: '6f5a27a0-0e2f-496e-afcc-7aae62eede10',
  DemoServer: 'e4b6e743-1f5b-491d-9364-e091086200f4',
  FullScreenDemoClient: '7b6231bd-eb89-45d3-af32-f70663b2f878',
  WindowDemoClient: 'ae45c3db-dc2e-4204-ae8b-374cdab8c62c',
  StartApp: 'da9ca56a-b2ad-4fff-8f8a-929b2927b442',
  OpenWebsite: '8a11a75d-b3db-48b6-b9cb-f8422ddd5b0c',
  TextMessage: 'e75ae9c8-ac17-4d00-8f0d-019348346208',
} as const;

export type FeatureUidKey = keyof typeof FeatureUid;
