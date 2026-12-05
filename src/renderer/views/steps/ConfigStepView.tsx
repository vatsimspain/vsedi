import { useEffect, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FONT_SIZES } from '../../../const/fontSize';
import { RANKS } from '../../../const/ranks';
import { useConfigController } from '../../controllers/ConfigController.controller';
import ConfirmModal from '../../components/ConfirmModal.component';
import { ArrowRightIcon } from '../../icons/ArrowRight.icon';
import { FolderIcon } from '../../icons/Folder.icon';
import type { StepProps } from '../../models/wizard.types';
import {
  Alert,
  Button,
  Field,
  SectionLabel,
  Segmented,
  Select,
  SelectableCard,
  StepFooter,
  StepLayout,
  TextInput,
} from '../../components/ui';

export default function ConfigStepView({
  formData,
  setFormData,
  onNext,
  onBack,
  betaMode,
}: StepProps) {
  const { t } = useTranslation();
  const { pickSectorsFolder } = useConfigController(setFormData);

  // "Update only" and backup/clean only make sense when the selected folder
  // already has sectors in it. On a first install, hide both options and
  // force a full install without backup. null = not known yet (scanning).
  const [hasExistingSectors, setHasExistingSectors] = useState<boolean | null>(
    null,
  );

  // Full install (data_install.zip) is the default. Checking "update only"
  // switches to data_update.zip, which skips some files, so that choice is
  // gated behind a confirmation modal.
  const [showUpdateWarning, setShowUpdateWarning] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const folder = formData.sectorsFolder;
    setHasExistingSectors(null);
    if (!folder) return undefined;
    window.electron.airac
      .scan(folder)
      .then((scanned) => {
        if (cancelled) return;
        const found = Object.values(scanned).some((e) => e.length > 0);
        setHasExistingSectors(found);
        if (
          !found &&
          (formData.backupAndCleanSectors ||
            !formData.overwriteSettings ||
            formData.keepWindowPositions)
        ) {
          setFormData({
            backupAndCleanSectors: false,
            overwriteSettings: true,
            keepWindowPositions: false,
          });
        }
      })
      .catch(() => {
        if (cancelled) return;
        setHasExistingSectors(false);
        setFormData({
          backupAndCleanSectors: false,
          overwriteSettings: true,
          keepWindowPositions: false,
        });
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [formData.sectorsFolder]);

  return (
    <StepLayout
      title={t('config.title')}
      subtitle={t('config.subtitle')}
      footer={
        <StepFooter onBack={onBack}>
          {!formData.sectorsFolder && (
            <span className="text-xs text-zinc-500">
              {t('config.folder_required')}
            </span>
          )}
          <Button
            variant="primary"
            onClick={onNext}
            disabled={!formData.sectorsFolder}
          >
            {t('nav.continue')}
            <ArrowRightIcon />
          </Button>
        </StepFooter>
      }
    >
      <section>
        <SectionLabel>{t('config.section_account')}</SectionLabel>
        <div className="grid grid-cols-2 gap-x-4 gap-y-4">
          <Field label={t('config.cid')} htmlFor="cid">
            <TextInput
              id="cid"
              type="text"
              inputMode="numeric"
              autoComplete="off"
              placeholder={t('config.cid_placeholder')}
              value={formData.cid}
              onChange={(e) =>
                setFormData({ cid: e.target.value.replace(/\D/g, '') })
              }
            />
          </Field>

          <Field label={t('config.password')} htmlFor="password">
            <TextInput
              id="password"
              type="password"
              autoComplete="off"
              placeholder="••••••••"
              value={formData.password}
              onChange={(e) => setFormData({ password: e.target.value })}
            />
          </Field>

          <Field label={t('config.name')} htmlFor="name">
            <TextInput
              id="name"
              type="text"
              placeholder={t('config.name_placeholder')}
              value={formData.name}
              onChange={(e) => setFormData({ name: e.target.value })}
            />
          </Field>

          <Field label={t('config.rank')} htmlFor="rank">
            <Select
              id="rank"
              value={formData.rank}
              onChange={(e) => setFormData({ rank: e.target.value })}
            >
              {RANKS.map((r) => (
                <option key={r.value} value={r.value} className="bg-zinc-800">
                  {t(`ranks.${r.value || 'placeholder'}`)}
                </option>
              ))}
            </Select>
          </Field>

          <Field label={t('config.hoppie')} htmlFor="hoppieCode">
            <TextInput
              id="hoppieCode"
              type="password"
              autoComplete="off"
              placeholder={t('config.hoppie_placeholder')}
              value={formData.hoppieCode}
              onChange={(e) => setFormData({ hoppieCode: e.target.value })}
            />
          </Field>

          <Field label={t('config.font_size')}>
            <Segmented
              name="fontSize"
              value={formData.fontSize}
              onChange={(fontSize) => setFormData({ fontSize })}
              options={FONT_SIZES.map((fs) => ({
                value: fs.value,
                label: t(`font_sizes.${fs.value}`),
              }))}
            />
          </Field>
        </div>
      </section>

      <section>
        <SectionLabel>{t('config.section_install')}</SectionLabel>
        <div className="flex flex-col gap-3">
          <Field
            label={t('config.sectors_folder')}
            htmlFor="sectorsFolder"
            hint={t('config.sectors_desc')}
          >
            <div className="flex gap-2">
              <TextInput
                id="sectorsFolder"
                className="flex-1 min-w-0 cursor-pointer"
                type="text"
                readOnly
                placeholder={t('config.sectors_placeholder')}
                value={formData.sectorsFolder}
                title={formData.sectorsFolder || undefined}
                onClick={pickSectorsFolder}
              />
              <Button variant="secondary" onClick={pickSectorsFolder}>
                <FolderIcon />
                {t('config.browse')}
              </Button>
            </div>
          </Field>

          {hasExistingSectors === false && (
            <Alert tone="info">{t('config.first_install_info')}</Alert>
          )}

          {hasExistingSectors && (
            <SelectableCard
              indicator="checkbox"
              selected={!formData.overwriteSettings}
              onClick={() => {
                if (formData.overwriteSettings) {
                  setShowUpdateWarning(true);
                } else {
                  setFormData({ overwriteSettings: true });
                }
              }}
              title={t('config.update_only_label')}
              description={t('config.update_only_desc')}
            />
          )}

          {hasExistingSectors && (
            <SelectableCard
              indicator="checkbox"
              selected={formData.keepWindowPositions}
              onClick={() =>
                setFormData({
                  keepWindowPositions: !formData.keepWindowPositions,
                })
              }
              title={t('config.keep_positions_label')}
              description={t('config.keep_positions_desc')}
            />
          )}

          {hasExistingSectors && (
            <SelectableCard
              indicator="checkbox"
              selected={formData.backupAndCleanSectors}
              onClick={() =>
                setFormData({
                  backupAndCleanSectors: !formData.backupAndCleanSectors,
                })
              }
              title={t('config.backup_label')}
              description={t('config.backup_desc')}
            />
          )}

          {betaMode && (
            <Field
              label={t('config.beta_password_label')}
              htmlFor="betaPassword"
            >
              <TextInput
                id="betaPassword"
                type="password"
                placeholder={t('config.beta_password_placeholder')}
                value={formData.betaPassword}
                onChange={(e) => setFormData({ betaPassword: e.target.value })}
              />
            </Field>
          )}
        </div>
      </section>

      {showUpdateWarning && (
        <ConfirmModal
          title={t('config.update_warning_title')}
          message={t('config.update_warning_message')}
          confirmLabel={t('config.update_warning_confirm')}
          cancelLabel={t('config.update_warning_cancel')}
          onCancel={() => setShowUpdateWarning(false)}
          onConfirm={() => {
            setFormData({ overwriteSettings: false });
            setShowUpdateWarning(false);
          }}
        />
      )}
    </StepLayout>
  );
}
