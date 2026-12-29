// Runs in the browser that posters.mjs opens: the site's own stage without the page around it.
import { cityBySlug } from '../../src/widgets/model-viewer/config/cities';
import { createCityStage } from '../../src/widgets/model-viewer/lib/city-stage';

/** The first view of a city as a picture, shown before the model is asked for. */
async function poster(slug: string, width: number, height: number, viewId?: string) {
  const city = cityBySlug(slug);
  if (!city) throw new Error(`No model of ${slug}`);
  const canvas = document.createElement('canvas');
  canvas.style.cssText = `position:fixed;inset:0;width:${width}px;height:${height}px`;
  document.body.append(canvas);
  const view = viewId ? city.views.find((v) => v.id === viewId) : city.views[0];
  if (!view) throw new Error(`Unknown view ${viewId} for ${slug}`);
  const stage = await createCityStage(canvas, city, true, false, undefined, undefined, view.asset);
  stage.resize();
  stage.show(view);
  const sheet = document.createElement('canvas');
  sheet.width = width;
  sheet.height = height;
  // The stage draws in the next frame. The picture lasts until that frame ends, so copy it there.
  await new Promise<void>((done) =>
    requestAnimationFrame(() => {
      sheet.getContext('2d')!.drawImage(canvas, 0, 0, width, height);
      done();
    }),
  );
  return sheet.toDataURL('image/webp', 0.8);
}

Object.assign(window, { poster });
