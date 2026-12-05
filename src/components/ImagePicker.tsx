import { useId, useRef, useState, type ChangeEvent } from 'react';
import { ImagePlus, Trash2 } from 'lucide-react';
import { useApp } from '../context/AppContext';

interface ImagePickerProps {
  value?: string;
  onChange: (value: string) => void;
  label?: string;
}

const MAX_IMAGE_BYTES = 1024 * 1024;

export default function ImagePicker({ value, onChange, label }: ImagePickerProps) {
  const { t } = useApp();
  const id = useId();
  const inputRef = useRef<HTMLInputElement>(null);
  const [error, setError] = useState('');

  const handleFile = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;

    if (!file.type.startsWith('image/')) {
      setError(t('imageTypeError'));
      return;
    }
    if (file.size > MAX_IMAGE_BYTES) {
      setError(t('imageTooLarge'));
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        onChange(reader.result);
        setError('');
      }
    };
    reader.onerror = () => setError(t('imageReadError'));
    reader.readAsDataURL(file);
  };

  return (
    <div className="field">
      <label htmlFor={`${id}-image`}>
        {label ?? t('itemImage')} <span className="label-optional">({t('optional')})</span>
      </label>
      <div className="image-picker">
        <span className={`image-picker-preview${value ? ' has-image' : ''}`} aria-hidden="true">
          {value ? <img src={value} alt="" /> : <ImagePlus size={22} />}
        </span>
        <span className="image-picker-copy">
          <span className="image-picker-actions">
            <button
              type="button"
              className="button button-secondary button-small"
              onClick={() => inputRef.current?.click()}
            >
              <ImagePlus size={15} aria-hidden="true" />
              {t('chooseImage')}
            </button>
            {value && (
              <button
                type="button"
                className="text-button image-picker-remove"
                onClick={() => {
                  onChange('');
                  setError('');
                }}
              >
                <Trash2 size={14} aria-hidden="true" />
                {t('removeImage')}
              </button>
            )}
          </span>
          <small>{t('itemImageHint')}</small>
        </span>
        <input
          ref={inputRef}
          id={`${id}-image`}
          type="file"
          accept="image/*"
          className="sr-only"
          tabIndex={-1}
          onChange={handleFile}
        />
      </div>
      {error && (
        <p className="field-error" role="alert">
          {error}
        </p>
      )}
    </div>
  );
}
