import { ChangeDetectionStrategy, Component, computed, input, linkedSignal } from '@angular/core';
import { RouterLink } from '@angular/router';
import type { ArdaDate } from '@shared/lib';
import { ringilTopologyAt, topologyWarning } from './topology';

@Component({
  selector: 'ac-outer-world-schema',
  imports: [RouterLink],
  templateUrl: './outer-world-schema.html',
  styleUrl: './outer-world-schema.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OuterWorldSchema {
  readonly date = input<ArdaDate>();

  protected readonly topology = linkedSignal(() => ringilTopologyAt(this.date()));
  protected readonly inland = computed(() => this.topology() === 'inland');
  protected readonly atlasParams = computed(() => ({
    t: this.inland() ? 'YT-1089' : 'YT-1099',
    place: 'sea-of-ringil',
  }));
  protected readonly warning = computed(() => topologyWarning(this.date()));
  protected readonly description = computed(() =>
    this.inland()
      ? 'Внутрішнє море Рінґіль лежить у південній частині суцільного материка. Західне й Східне моря відокремлені.'
      : 'Розширене море Рінґіль сполучається протоками із західним і східним морями. Південна суша відокремлена від Середзем’я.',
  );
}
