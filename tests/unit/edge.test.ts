import nock from 'nock';

import { UpsunClient } from '../../src/upsun.js';

const REFRESH_PATH = '/projects/proj-1/environments/main/edge-refresh';

describe('Edge', () => {
  let client: UpsunClient;

  const api = () =>
    nock('https://api.upsun.com', { reqheaders: { authorization: 'Bearer test-token' } });

  beforeEach(() => {
    client = new UpsunClient();
    client.setBearerToken('test-token');
  });

  it('should refresh the edge without a cache purge by default', async () => {
    api().post(REFRESH_PATH, { purge: false }).reply(202, { status: 'Accepted', code: 202 });

    await expect(client.environments.refreshEdge('proj-1', 'main')).resolves.toEqual({
      status: 'Accepted',
      code: 202,
    });
  });

  it('should purge the cache on request', async () => {
    api().post(REFRESH_PATH, { purge: true }).reply(202, { status: 'Accepted', code: 202 });

    await expect(client.environments.refreshEdge('proj-1', 'main', true)).resolves.toEqual({
      status: 'Accepted',
      code: 202,
    });
  });

  it.each([
    ['', 'main', 'Project ID is required'],
    ['proj-1', '', 'Environment ID is required'],
  ])('refreshEdge(%j, %j) should throw "%s"', async (projectId, environmentId, message) => {
    await expect(client.environments.refreshEdge(projectId, environmentId)).rejects.toThrow(
      message,
    );
  });

  it('should reject when the environment is not served through the edge', async () => {
    api().post(REFRESH_PATH).reply(400);

    await expect(client.environments.refreshEdge('proj-1', 'main')).rejects.toThrow('HTTP 400');
  });

  it('should change only the cache purge on deploy in the project settings', async () => {
    api()
      .patch('/projects/proj-1/settings', { edge: { purge_cache_on_deploy: false } })
      .reply(202, { status: 'Accepted', code: 202 });

    await expect(
      client.projects.updateSettings('proj-1', { edge: { purgeCacheOnDeploy: false } }),
    ).resolves.toEqual({ status: 'Accepted', code: 202 });
  });
});
