export const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'Manifest API',
    version: '0.1.0',
    description:
      'AI freight document processing. The AI proposes, a human approves.',
  },
  servers: [{ url: '/' }],
  tags: [{ name: 'System', description: 'Service health' }],
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Check the API, database and Redis',
        responses: {
          '200': {
            description: 'Everything is up',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    status: { type: 'string', example: 'ok' },
                    database: { type: 'string', example: 'up' },
                    redis: { type: 'string', example: 'up' },
                  },
                },
              },
            },
          },
          '503': { description: 'Database or Redis is down' },
        },
      },
    },
  },
};