import { ChangeDetectionStrategy, Component, computed, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { parseChronicleText } from '@shared/lib';
import { resolveSlug } from '../../lib/resolve-slug';

type RenderSegment =
  | { readonly kind: 'text'; readonly text: string }
  | {
      readonly kind: 'link';
      readonly text: string;
      readonly original: string;
      readonly route: readonly string[] | null;
    };

/** Renders chronicle prose containing `[[slug]]` and `[[slug|label]]` inline links. */
@Component({
  selector: 'ac-chronicle-text',
  imports: [RouterLink],
  templateUrl: './chronicle-text.html',
  styleUrl: './chronicle-text.scss',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class ChronicleText {
  readonly text = input.required<string>();

  protected readonly segments = computed<readonly RenderSegment[]>(() =>
    parseChronicleText(this.text()).map((seg) => {
      if (seg.kind === 'text') return { kind: 'text', text: seg.value };
      const target = resolveSlug(seg.slug);
      return {
        kind: 'link',
        text: seg.label ?? target?.label ?? seg.slug,
        original: target?.original ?? seg.slug,
        route: target?.route ?? null,
      };
    }),
  );
}
