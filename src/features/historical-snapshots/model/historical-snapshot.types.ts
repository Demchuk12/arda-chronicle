import type { GeographyState } from '@entities/atlas';
import type { ArdaDate } from '@shared/lib';
import type { SourceRef } from '@shared/model';

/** An atlas camera in world-space units; orientation is optional and measured in radians. */
export interface CameraLink {
  readonly x: number;
  readonly y: number;
  readonly span: number;
  readonly tilt?: number;
  readonly bearing?: number;
}

export interface SnapshotPair {
  readonly id: string;
  readonly title: string;
  /** The event label, distinct from the atlas's adjacent yearly states. */
  readonly dateLabel: string;
  readonly summary: string;
  readonly note: string;
  readonly from: ArdaDate;
  readonly to: ArdaDate;
  readonly fromState: GeographyState;
  readonly toState: GeographyState;
  readonly sources: readonly SourceRef[];
  /** Shared framing suggestion, not an assertion of historical camera or map scale. */
  readonly focus?: CameraLink;
}
