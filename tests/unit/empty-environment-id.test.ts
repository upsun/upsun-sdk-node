import { UpsunClient } from '../../src/upsun.js';

// An empty value is often an unset variable: it must not select the project.
describe('Methods without a usable environment ID', () => {
  const client = new UpsunClient();
  client.setBearerToken('test-token');
  const { activities, domains, environments } = client;

  // The types refuse null and undefined, but a JavaScript caller can give them.
  describe.each([[''], [null], [undefined]])('client.environments with %p', value => {
    const environmentId = value as string;

    it.each<[string, () => Promise<unknown>]>([
      ['addDomain', () => environments.addDomain('proj-1', environmentId, 'example.com')],
      ['deleteDomain', () => environments.deleteDomain('proj-1', environmentId, 'dom-1')],
      ['getDomain', () => environments.getDomain('proj-1', environmentId, 'dom-1')],
      ['listDomains', () => environments.listDomains('proj-1', environmentId)],
      ['updateDomain', () => environments.updateDomain('proj-1', environmentId, 'dom-1', {})],
      ['activityCancel', () => environments.activityCancel('proj-1', environmentId, 'act-1')],
      ['getActivity', () => environments.getActivity('proj-1', environmentId, 'act-1')],
      ['listActivities', () => environments.listActivities('proj-1', environmentId)],
    ])('%s throws "Environment ID is required"', async (_method, call) => {
      await expect(call()).rejects.toThrow('Environment ID is required');
    });
  });

  // Here, undefined is valid: it selects the project.
  describe.each([[''], [null]])('client.domains with %p', value => {
    const environmentId = value as string;

    it.each<[string, () => Promise<unknown>]>([
      [
        'add',
        () => domains.add('proj-1', 'example.com', undefined, undefined, undefined, environmentId),
      ],
      ['delete', () => domains.delete('proj-1', 'dom-1', environmentId)],
      ['get', () => domains.get('proj-1', 'dom-1', environmentId)],
      ['list', () => domains.list('proj-1', environmentId)],
      ['update', () => domains.update('proj-1', 'dom-1', {}, environmentId)],
    ])('%s throws "Environment ID is required"', async (_method, call) => {
      await expect(call()).rejects.toThrow('Environment ID is required');
    });
  });

  describe.each([[''], [null]])('client.activities with %p', value => {
    const environmentId = value as string;

    it.each<[string, () => Promise<unknown>]>([
      ['cancel', () => activities.cancel('proj-1', 'act-1', environmentId)],
      ['get', () => activities.get('proj-1', 'act-1', environmentId)],
      ['list', () => activities.list('proj-1', environmentId)],
      ['log', () => activities.log('proj-1', 'act-1', environmentId)],
    ])('%s throws "Environment ID is required"', async (_method, call) => {
      await expect(call()).rejects.toThrow('Environment ID is required');
    });
  });
});
