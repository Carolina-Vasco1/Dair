export const requestUploadUrlSchema = {
  body: {
    type: 'object',
    required: ['fileName', 'mimeType'],
    properties: {
      fileName: { type: 'string', minLength: 1, maxLength: 255 },
      mimeType: {
        type: 'string',
        enum: ['audio/m4a', 'audio/mpeg', 'audio/wav', 'audio/x-m4a', 'audio/mp4'],
      },
      durationSec: { type: 'number', minimum: 0 },
    },
  },
  response: {
    200: {
      type: 'object',
      properties: {
        uploadUrl: { type: 'string' },
        audioRecordId: { type: 'string' },
        storageKey: { type: 'string' },
      },
    },
  },
};

export const confirmUploadSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: { id: { type: 'string', format: 'uuid' } },
  },
};

export const getStatusSchema = {
  params: {
    type: 'object',
    required: ['id'],
    properties: { id: { type: 'string', format: 'uuid' } },
  },
};