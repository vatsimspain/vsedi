import { useTranslation } from 'react-i18next';
import { EXTRAS } from '../../../const/extras.config';
import { ArrowRightIcon } from '../../icons/ArrowRight.icon';
import type { StepProps } from '../../models/wizard.types';
import {
  Badge,
  Button,
  SelectableCard,
  StepFooter,
  StepLayout,
} from '../../components/ui';

export default function ExtrasStepView({
  formData,
  setFormData,
  onNext,
  onBack,
}: StepProps) {
  const { t } = useTranslation();
  const selected = formData.extras;

  const toggle = (id: string) => {
    if (EXTRAS.find((e) => e.id === id)?.mandatory) return;
    setFormData({
      extras: selected.includes(id)
        ? selected.filter((e) => e !== id)
        : [...selected, id],
    });
  };

  return (
    <StepLayout
      title={t('extras.title')}
      subtitle={t('extras.subtitle')}
      footer={
        <StepFooter onBack={onBack}>
          <Button variant="primary" onClick={onNext}>
            {selected.length > 0
              ? selected.length === 1
                ? t('extras.install_one')
                : t('extras.install_many', { count: selected.length })
              : t('extras.continue_without')}
            <ArrowRightIcon />
          </Button>
        </StepFooter>
      }
    >
      <div className="flex flex-col gap-2">
        {EXTRAS.map((extra) => (
          <SelectableCard
            key={extra.id}
            indicator="checkbox"
            selected={selected.includes(extra.id)}
            locked={extra.mandatory}
            onClick={() => toggle(extra.id)}
            title={t(`extras_config.${extra.id}_name`)}
            meta={
              <>
                {extra.version && (
                  <Badge>{t(`extras_config.${extra.id}_version`)}</Badge>
                )}
                {extra.mandatory && (
                  <Badge tone="success">{t('extras.mandatory_badge')}</Badge>
                )}
              </>
            }
            description={t(`extras_config.${extra.id}_desc`)}
          />
        ))}
      </div>
    </StepLayout>
  );
}
