import { useTranslation } from 'react-i18next';
import { FolderIcon } from '../icons/Folder.icon';
import { Button } from './ui';

export default function OpenLogFolderButton() {
  const { t } = useTranslation();
  return (
    <Button
      variant="danger"
      size="sm"
      onClick={() => window.electron.app.openLogFolder()}
    >
      <FolderIcon />
      {t('common.open_log_folder')}
    </Button>
  );
}
