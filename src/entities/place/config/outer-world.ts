import { NAMES } from '@shared/config';
import type { ArdaDate, EraId, Interval } from '@shared/lib';
import type { SourceRef } from '@shared/model';
import type { PlaceEntry } from '../model/place.types';

const at = (era: EraId, year: number): ArdaDate => ({ era, year });
const OLD_WORLD: readonly Interval[] = [{ from: at('YT', 1), to: at('SA', 3319) }];
const AFTER_WAR: readonly Interval[] = [{ from: at('YT', 1099), to: at('SA', 3319) }];
const AMBARKANTA: SourceRef = {
  book: 'shaping-of-middle-earth',
  section: 'V «Амбарканта: про будову світу», текст і коментар (с. 239, 292–294)',
};
const MAP_IV: SourceRef = {
  book: 'shaping-of-middle-earth',
  section: 'V «Амбарканта», мапа IV (до Війни богів)',
};
const MAP_V: SourceRef = {
  book: 'shaping-of-middle-earth',
  section: 'V «Амбарканта», мапа V (після Війни богів, с. 250)',
};
const ANNALS: SourceRef = {
  book: 'morgoths-ring',
  section: 'II «Аннали Аману», записи за 1090–1099 роки Дерев',
};
const EMPTY_LANDS: SourceRef = {
  book: 'lost-road',
  section: 'Част. I, II «Падіння Нуменору», (iv), коментар Крістофера Толкіна, с. 32',
};

/**
 * The article coordinates are representative points on the existing atlas reconstruction,
 * not surveyed positions. Existing continent labels remain the primary map labels.
 */
export const OUTER_WORLD_PLACES: readonly PlaceEntry[] = [
  {
    slug: 'dark-land',
    name: NAMES['dark-land'],
    kind: 'region',
    coords: [340, 2140],
    labelSide: 'end',
    showOnMap: false,
    dateWindowKind: 'reconstruction',
    exists: AFTER_WAR,
    summary:
      'Окремий материк на півдні та південному сході давньої Арди, відділений від Середзем’я Війною валар.',
    retelling:
      'На ранній мапі IV «Амбарканти» південні землі ще належать до одного материка зі Середзем’ям. Під час [[event-chaining-of-melkor|Війни валар проти Мелькора]] (1090–1099 роки Дерев за «Анналами Аману») [[sea-of-ringil|море Рінґіль]] розширилося, з’єднавши західні й [[east-sea|східні води]]. На мапі V за новою протокою лежить відокремлена Темна Земля. Толкін не називає її мешканців, міст, держав чи народів; це не означає, що материк був безлюдним. Крістофер Толкін припускав, що він міг входити до Порожніх Земель, долю яких змінило [[event-downfall|падіння Нуменору]], але не вважав цього певним.',
    note: 'Назву й історію відокремлення засвідчує рання версія космології, а не докладний пізній атлас. Показ від кінця війни до катастрофи 3319 року Другої епохи є межами реконструкції, а не твердженням про зникнення материка. Береги, гори, клімат і можливе населення невідомі; точний обрис материка не заданий.',
    sources: [MAP_IV, MAP_V, AMBARKANTA, ANNALS, EMPTY_LANDS],
  },
  {
    slug: 'lands-of-sun',
    name: NAMES['lands-of-sun'],
    kind: 'region',
    coords: [2733, 1080],
    labelSide: 'start',
    showOnMap: false,
    dateWindowKind: 'reconstruction',
    exists: OLD_WORLD,
    summary: 'Далекий східний материк пласкої Арди, відділений від Середзем’я Східним морем.',
    retelling:
      'У схемі світу з «Амбарканти» східна земля відповідає західному Аману за розташуванням, а її великий дугоподібний хребет — [[walls-of-sun|Стінам Сонця]] — Пелорі. Між цим материком і Середзем’ям лежить [[east-sea|Східне море]]. На мапі V Толкін також називає цю землю випаленою Землею Сонця. В «Акаллабет» ідеться про перетворення світу після падіння Нуменору. Крістофер Толкін у коментарі до ранньої версії цієї оповіді пов’язує згадані там Порожні Землі насамперед із Землею Сонця, можливо також із [[dark-land|Темною Землею]].',
    note: 'Немає опису окремих міст чи мешканців материка. Назва не доводить, що вся територія була пустелею. Форма, масштаб і доля після катастрофи Нуменору не встановлені; показ обмежено реконструкцією пласкої Арди.',
    sources: [AMBARKANTA, MAP_V, EMPTY_LANDS, { book: 'silmarillion', section: 'Акаллабет' }],
  },
  {
    slug: 'walls-of-sun',
    name: NAMES['walls-of-sun'],
    kind: 'mountain',
    coords: [2791, 670],
    labelSide: 'start',
    showOnMap: false,
    dateWindowKind: 'reconstruction',
    exists: OLD_WORLD,
    summary: 'Великий вигнутий гірський хребет на далекому сході Арди, відповідник Пелорі.',
    retelling:
      'В «Амбарканті» гори простягаються дугою на [[lands-of-sun|Землі Сонця]]. Вони утворюють східний відповідник гір Пелорі в Амані, хоча їхня висота менша. На схемі будови давньої Арди цей хребет позначає східну межу шару звичайного повітря над Середзем’ям і морями.',
    note: 'Джерело дає лише загальну форму та співвідношення з Пелорі, а не висоти, назви вершин, перевали або геологічний склад. Положення позначки є умовним.',
    sources: [AMBARKANTA, MAP_V],
  },
  {
    slug: 'sea-of-ringil',
    name: NAMES['sea-of-ringil'],
    kind: 'region',
    coords: [1140, 1920],
    labelSide: 'end',
    showOnMap: false,
    dateWindowKind: 'reconstruction',
    exists: OLD_WORLD,
    summary:
      'Південне внутрішнє море давнього Середзем’я, яке згодом стало частиною великого міжматерикового водного проходу.',
    retelling:
      'За ранньою версією «Амбарканти» після падіння південного Світильника [[ormal|Ормала]] виникло внутрішнє море Рінґіль. До Війни валар воно лежало між [[ancient-grey-mountains|давніми Сірими горами]] на заході й [[yellow-mountains|Жовтими горами]] на сході. Під час війни його води розійшлися на північний схід і через протоки сполучили західне море зі [[east-sea|Східним морем]]. Відтак від Середзем’я відділилася [[dark-land|Темна Земля]]. У ранній мапі V цей колишній басейн також позначено як East Sea, тому не слід плутати його з початковим східним океаном.',
    note: 'На карті показано два умовні стани басейну; спільна позначка допомагає порівняти давнє внутрішнє море з пізнішим морським проходом. Мапа IV і мапа V описують різні стани; точні береги й подальша доля басейну невідомі.',
    sources: [MAP_IV, MAP_V, AMBARKANTA, ANNALS],
  },
  {
    slug: 'east-sea',
    name: NAMES['east-sea'],
    kind: 'region',
    coords: [2530, 900],
    labelSide: 'start',
    showOnMap: false,
    dateWindowKind: 'reconstruction',
    exists: OLD_WORLD,
    summary: 'Океан між Середзем’ям і далеким східним материком, Землею Сонця.',
    retelling:
      'У первісній симетричній схемі Арди Східне море було відповідником західного моря Белегаеру. Після падіння Світильників Середзем’я змістилося на схід, тому західне море розширилося, а східне звузилося. Війна валар з’єднала ці моря водами [[sea-of-ringil|Рінґілю]]. На східному боці океану лежали [[lands-of-sun|Землі Сонця]]. Ранні карти розміщують [[hildorien|Гільдоріен]], землю пробудження людей, неподалік його західного берега. Нуменорці подорожували до крайнього сходу світу; точні маршрути та обриси океану після падіння Нуменору не відомі.',
    note: 'Морська позначка та ширина океану є орієнтовними. Давні схеми створено до пізнішого переосмислення будови Арди Толкіном; межі показу не є датами зникнення моря.',
    sources: [AMBARKANTA, MAP_IV, MAP_V, { book: 'silmarillion', section: 'Акаллабет' }],
  },
];
