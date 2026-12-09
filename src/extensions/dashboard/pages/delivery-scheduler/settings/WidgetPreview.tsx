import React from 'react';
import { Text } from '@wix/design-system';
import { DEFAULT_SETTINGS } from '../../../../../lib/defaults';
import type { SettingsInput } from '../../../../../lib/schemas';
import { renderPreviewHtml } from '../../../../../widget/preview';
import { useDashboardI18n } from '../LanguageContext';

/**
 * Renders the real customer widget markup with the unsaved settings. The
 * renderer escapes all merchant text, and colours/fonts are schema-validated,
 * so injecting it is safe. Invalid in-progress values fall back to the last render.
 */
export const WidgetPreview = ({ value }: { value: SettingsInput }) => {
  const { t } = useDashboardI18n();
  const lastGood = React.useRef('');
  let html = lastGood.current;
  try {
    html = renderPreviewHtml({ ...DEFAULT_SETTINGS, ...value, configured: true }, value.translations.defaultLocale);
    lastGood.current = html;
  } catch (error) {
    console.error('Preview render failed', error);
  }
  return (
    <div className="ds-preview">
      <div className="ds-preview__frame">
        <div className="ds-preview__bar" aria-hidden="true">
          <span />
          <span />
          <span />
        </div>
        <div className="ds-preview__canvas" dangerouslySetInnerHTML={{ __html: html }} />
      </div>
      <Text size="tiny" secondary>{t('settings.previewNote')}</Text>
    </div>
  );
};
