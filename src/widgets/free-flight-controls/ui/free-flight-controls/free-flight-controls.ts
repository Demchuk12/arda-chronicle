import { ChangeDetectionStrategy, Component, computed, input, output } from '@angular/core';

export type FreeFlightAction =
  | 'pan-up'
  | 'pan-down'
  | 'pan-left'
  | 'pan-right'
  | 'orbit-left'
  | 'orbit-right'
  | 'pitch-up'
  | 'pitch-down'
  | 'zoom-in'
  | 'zoom-out'
  | 'reset';

interface FlightButton {
  readonly action: FreeFlightAction;
  readonly label: string;
  readonly key?: string;
  readonly path: string;
}

interface FlightGroup {
  readonly label: string;
  readonly buttons: readonly FlightButton[];
}

const GROUPS: readonly FlightGroup[] = [
  {
    label: 'Рух',
    buttons: [
      { action: 'pan-left', label: 'Рух ліворуч', key: 'A', path: 'M20 12H4m6-6-6 6 6 6' },
      { action: 'pan-up', label: 'Рух уперед', key: 'W', path: 'M12 20V4m-6 6 6-6 6 6' },
      { action: 'pan-down', label: 'Рух назад', key: 'S', path: 'M12 4v16m-6-6 6 6 6-6' },
      { action: 'pan-right', label: 'Рух праворуч', key: 'D', path: 'M4 12h16m-6-6 6 6-6 6' },
    ],
  },
  {
    label: 'Масштаб',
    buttons: [
      { action: 'zoom-out', label: 'Віддалити', path: 'M5 12h14' },
      { action: 'zoom-in', label: 'Наблизити', path: 'M5 12h14M12 5v14' },
    ],
  },
  {
    label: 'Поворот',
    buttons: [
      {
        action: 'orbit-left',
        label: 'Повернути ліворуч',
        key: 'Q',
        path: 'M4 12a8 8 0 1 1 2 6m-2-12v6h6',
      },
      {
        action: 'orbit-right',
        label: 'Повернути праворуч',
        key: 'E',
        path: 'M20 12a8 8 0 1 0-2 6m2-12v6h-6',
      },
    ],
  },
  {
    label: 'Нахил',
    buttons: [
      { action: 'pitch-up', label: 'Підняти погляд', key: 'R', path: 'm7 10 5-5 5 5M5 17h14' },
      { action: 'pitch-down', label: 'Опустити погляд', key: 'F', path: 'm7 10 5 5 5-5M5 19h14' },
    ],
  },
  {
    label: 'Вигляд',
    buttons: [
      {
        action: 'reset',
        label: 'Відновити початковий вигляд',
        path: 'M5 10a7 7 0 1 1 1 7M5 5v5h5',
      },
    ],
  },
];

const DIRECTIONS = ['Пн', 'ПнСх', 'Сх', 'ПдСх', 'Пд', 'ПдЗх', 'Зх', 'ПнЗх'] as const;
const ZOOM_FORMAT = new Intl.NumberFormat('uk-UA', { maximumFractionDigits: 1 });

/** Stateless HUD. The atlas controller owns camera motion and keyboard/gesture input. */
@Component({
  selector: 'ac-free-flight-controls',
  templateUrl: './free-flight-controls.html',
  styleUrls: ['./free-flight-controls.scss', './free-flight-help.scss'],
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FreeFlightControls {
  readonly bearing = input(0);
  readonly pitch = input(0);
  readonly zoom = input(1);
  readonly landmark = input<string>();
  readonly landmarkGuide = input<string>();
  readonly cityAvailable = input(false);

  readonly action = output<FreeFlightAction>();
  readonly closed = output<void>();
  readonly citySelected = output<void>();

  protected readonly groups = GROUPS;
  protected readonly compassAngle = computed(() => ((this.bearing() % 360) + 360) % 360);
  protected readonly heading = computed(() => {
    const degrees = Math.round(this.compassAngle()) % 360;
    const direction = DIRECTIONS[Math.round(degrees / 45) % 8];
    return `${direction} ${degrees}°`;
  });
  protected readonly pitchLabel = computed(() => `${Math.round(this.pitch())}°`);
  protected readonly zoomLabel = computed(() => `${ZOOM_FORMAT.format(this.zoom())}×`);
}
