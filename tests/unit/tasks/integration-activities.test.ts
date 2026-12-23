import nock from 'nock';

import { UpsunClient } from '../../../src/upsun.js';

const ACTIVITIES_PATH = '/projects/proj-1/integrations/int-1/activities';

describe('IntegrationsTask activities', () => {
  let client: UpsunClient;

  const api = () =>
    nock('https://api.upsun.com', { reqheaders: { authorization: 'Bearer test-token' } });

  beforeEach(() => {
    client = new UpsunClient();
    client.setBearerToken('test-token');
  });

  it('should list the activities of an integration in the API order', async () => {
    api()
      .get(ACTIVITIES_PATH)
      .reply(200, [
        { id: 'act-2', created_at: '2026-12-22T11:00:00Z', commands: [] },
        { id: 'act-1', created_at: '2026-12-22T10:00:00Z', commands: [] },
      ]);

    await expect(client.integrations.listActivities('proj-1', 'int-1')).resolves.toMatchObject([
      { id: 'act-2', createdAt: new Date('2026-12-22T11:00:00Z') },
      { id: 'act-1', createdAt: new Date('2026-12-22T10:00:00Z') },
    ]);
  });

  it('should get an activity of an integration', async () => {
    api()
      .get(`${ACTIVITIES_PATH}/act-1`)
      .reply(200, {
        id: 'act-1',
        created_at: '2026-12-22T10:00:00Z',
        integration: 'int-1',
        commands: [{ app: 'app', type: 'build', exit_code: 1 }],
      });

    const activity = await client.integrations.getActivity('proj-1', 'int-1', 'act-1');

    expect(activity).toMatchObject({
      id: 'act-1',
      createdAt: new Date('2026-12-22T10:00:00Z'),
      integration: 'int-1',
      commands: [{ exitCode: 1 }],
    });
  });

  it('should cancel an activity of an integration', async () => {
    api().post(`${ACTIVITIES_PATH}/act-1/cancel`).reply(202, { status: 'Accepted', code: 202 });

    await expect(client.integrations.cancelActivity('proj-1', 'int-1', 'act-1')).resolves.toEqual({
      status: 'Accepted',
      code: 202,
    });
  });

  it.each([
    ['listActivities', ['', 'int-1'], 'Project ID is required'],
    ['listActivities', ['proj-1', ''], 'Integration ID is required'],
    ['getActivity', ['', 'int-1', 'act-1'], 'Project ID is required'],
    ['getActivity', ['proj-1', '', 'act-1'], 'Integration ID is required'],
    ['getActivity', ['proj-1', 'int-1', ''], 'Activity ID is required'],
    ['cancelActivity', ['', 'int-1', 'act-1'], 'Project ID is required'],
    ['cancelActivity', ['proj-1', '', 'act-1'], 'Integration ID is required'],
    ['cancelActivity', ['proj-1', 'int-1', ''], 'Activity ID is required'],
  ] as const)('%s(%j) should throw "%s"', async (method, args, message) => {
    const call = client.integrations[method] as (...ids: readonly string[]) => Promise<unknown>;

    await expect(call.apply(client.integrations, [...args])).rejects.toThrow(message);
  });

  it('should reject with the API error when the list fails', async () => {
    api().get(ACTIVITIES_PATH).reply(404);

    await expect(client.integrations.listActivities('proj-1', 'int-1')).rejects.toThrow('HTTP 404');
  });

  it('should reject with the API error when the read fails', async () => {
    api().get(`${ACTIVITIES_PATH}/act-1`).reply(404);

    await expect(client.integrations.getActivity('proj-1', 'int-1', 'act-1')).rejects.toThrow(
      'HTTP 404',
    );
  });

  it('should reject with the API error when the cancellation fails', async () => {
    api().post(`${ACTIVITIES_PATH}/act-1/cancel`).reply(404);

    await expect(client.integrations.cancelActivity('proj-1', 'int-1', 'act-1')).rejects.toThrow(
      'HTTP 404',
    );
  });
});
