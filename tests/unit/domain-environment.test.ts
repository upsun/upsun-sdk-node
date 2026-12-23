import { UpsunClient } from '../../src/upsun.js';

describe('Domain methods with an empty environment ID', () => {
  const client = new UpsunClient();
  client.setBearerToken('test-token');

  // An empty string is often an unset variable: it must not select the production domains.
  it.each<[string, () => Promise<unknown>]>([
    ['environments.addDomain', () => client.environments.addDomain('proj-1', '', 'example.com')],
    ['environments.deleteDomain', () => client.environments.deleteDomain('proj-1', '', 'dom-1')],
    ['environments.getDomain', () => client.environments.getDomain('proj-1', '', 'dom-1')],
    ['environments.listDomains', () => client.environments.listDomains('proj-1', '')],
    [
      'environments.updateDomain',
      () => client.environments.updateDomain('proj-1', '', 'dom-1', { isDefault: true }),
    ],
    [
      'domains.add',
      () => client.domains.add('proj-1', 'example.com', undefined, undefined, undefined, ''),
    ],
    ['domains.delete', () => client.domains.delete('proj-1', 'dom-1', '')],
    ['domains.get', () => client.domains.get('proj-1', 'dom-1', '')],
    ['domains.list', () => client.domains.list('proj-1', '')],
    ['domains.update', () => client.domains.update('proj-1', 'dom-1', { isDefault: true }, '')],
  ])('%s throws "Environment ID is required"', async (_method, call) => {
    await expect(call()).rejects.toThrow('Environment ID is required');
  });

  // A JavaScript caller can omit the argument that TypeScript requires.
  it('environments.deleteDomain throws when the environment ID is undefined', async () => {
    await expect(
      client.environments.deleteDomain('proj-1', undefined as unknown as string, 'dom-1'),
    ).rejects.toThrow('Environment ID is required');
  });
});
