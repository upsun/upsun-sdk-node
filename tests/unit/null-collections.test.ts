import nock from 'nock';

import { UpsunClient } from '../../src/upsun.js';

describe('Collections in a request body', () => {
  const accepted = { status: 'Accepted', code: 202 };
  let client: UpsunClient;

  const api = () => nock('https://api.upsun.com');

  beforeEach(() => {
    client = new UpsunClient();
    client.setBearerToken('test-token');
  });

  it('sends null for a nullable map', async () => {
    api().patch('/projects/proj-1/settings', { data_retention: null }).reply(202, accepted);

    await expect(
      client.projects.updateSettings('proj-1', { dataRetention: null }),
    ).resolves.toEqual(accepted);
  });

  it('leaves out a nullable map that is not set', async () => {
    api().patch('/projects/proj-1/settings', {}).reply(202, accepted);

    await expect(
      client.projects.updateSettings('proj-1', { dataRetention: undefined }),
    ).resolves.toEqual(accepted);
  });

  it('converts each value of a nullable map', async () => {
    api()
      .patch('/projects/proj-1/settings', {
        data_retention: { production: { max_backups: 5, default_config: { manual_count: 2 } } },
      })
      .reply(202, accepted);

    await expect(
      client.projects.updateSettings('proj-1', {
        dataRetention: { production: { maxBackups: 5, defaultConfig: { manualCount: 2 } } },
      }),
    ).resolves.toEqual(accepted);
  });

  it('sends null for a nullable array', async () => {
    api()
      .patch('/projects/proj-1/deployments/target-1', {
        type: 'foundation',
        name: 'target',
        hosts: null,
      })
      .reply(202, accepted);

    await expect(
      client.projects.updateDeployment('proj-1', 'target-1', {
        type: 'foundation',
        name: 'target',
        hosts: null,
      }),
    ).resolves.toEqual(accepted);
  });
});
