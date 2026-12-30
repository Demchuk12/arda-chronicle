export type { SnapshotPair, CameraLink } from './model/historical-snapshot.types';
export { SNAPSHOT_PAIRS, findSnapshotPair, snapshotPairsForTrip } from './config/snapshot-pairs';
export {
  CAMERA_LINK_BOUNDS,
  clampCameraLink,
  encodeCameraLink,
  decodeCameraLink,
  isFlightCameraLink,
} from './lib/camera-link';
