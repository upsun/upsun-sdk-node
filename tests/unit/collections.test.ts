import nock from 'nock';

import { TaskApi } from '../../src/api/index.js';
import type { ComposableBuilder } from '../../src/model/index.js';
import {
  ApiTokenFromJSON,
  AutoscalerTriggersFromJSON,
  ComposableImagesToJSON,
  DomainPatchFromJSON,
  FoundationDeploymentTargetPatchFromJSON,
  ProjectPermissionsFromJSON,
  RouteCollectionFromJSON,
} from '../../src/model/index.js';
import { UpsunClient } from '../../src/upsun.js';

describe('Collection responses', () => {
  let client: UpsunClient;

  beforeEach(() => {
    client = new UpsunClient();
    client.setBearerToken('test-token');
  });

  it('should convert each item to its model', async () => {
    nock('https://api.upsun.com')
      .get('/projects/proj-1/activities')
      .reply(200, [
        { id: 'act-2', created_at: '2026-12-22T11:00:00Z', commands: [{ exit_code: 1 }] },
        { id: 'act-1', created_at: '2026-12-22T10:00:00Z', commands: [] },
      ]);

    const activities = await client.activities.list('proj-1');

    expect(activities).toMatchObject([
      { id: 'act-2', createdAt: new Date('2026-12-22T11:00:00Z'), commands: [{ exitCode: 1 }] },
      { id: 'act-1', createdAt: new Date('2026-12-22T10:00:00Z'), commands: [] },
    ]);
    expect(activities[0]).not.toHaveProperty('created_at');
  });

  it('should convert each item to the model that its discriminator selects', async () => {
    nock('https://api.upsun.com')
      .get('/projects/proj-1/domains')
      .reply(200, [
        { type: 'production', name: 'a.example', is_default: true },
        { type: 'replacement', name: 'b.example', replacement_for: 'a.example' },
      ]);

    await expect(client.domains.list('proj-1')).resolves.toMatchObject([
      { type: 'production', isDefault: true },
      { type: 'replacement', replacementFor: 'a.example' },
    ]);
  });

  it('should keep the values of an array of unique items in JSON', async () => {
    nock('https://api.upsun.com')
      .get('/organizations/org-1')
      .reply(200, { id: 'org-1', capabilities: ['projects:create', 'teams'] });

    const organization = await client.organizations.info('org-1');

    expect(JSON.parse(JSON.stringify(organization))).toMatchObject({
      capabilities: ['projects:create', 'teams'],
    });
  });

  it('should keep the difference between a null field and an omitted field', async () => {
    nock('https://api.upsun.com')
      .get('/projects/proj-1/domains')
      .reply(200, [
        { type: 'production', name: 'a.example', edge: null },
        { type: 'production', name: 'b.example' },
      ]);

    const domains = await client.domains.list('proj-1');

    expect(domains).toMatchObject([{ edge: null }, { edge: undefined }]);
  });

  it('should keep a null field, whatever the type of the field', () => {
    const [route] = RouteCollectionFromJSON([{ type: 'upstream', primary: null }]);

    expect(route).toHaveProperty('primary', null);
    // new Date(null) gives 1970-01-01, not an error.
    expect(ApiTokenFromJSON({ last_used_at: null })).toHaveProperty('lastUsedAt', null);
    expect(AutoscalerTriggersFromJSON({ cpu: null })).toHaveProperty('cpu', null);
    expect(FoundationDeploymentTargetPatchFromJSON({ hosts: null })).toHaveProperty('hosts', null);
  });

  it('should keep the fields of an item that matches several models', async () => {
    // A task has no discriminator, and each task matches OCIBuilder, which defines only id and image.
    const task = { id: 'task-1', runtime: { version: '24' }, dependencies: {}, name: 'migrate' };
    nock('https://api.upsun.com')
      .get('/projects/proj-1/environments/main/tasks')
      .reply(200, [task]);

    await expect(
      new TaskApi(client.apiConfig).listProjectsEnvironmentsTasks({
        projectId: 'proj-1',
        environmentId: 'main',
      }),
    ).resolves.toStrictEqual([task]);
  });

  it('should keep a composable package that is a string or an object', async () => {
    const stack = {
      runtimes: [],
      packages: ['yq', { package: 'wkhtmltopdf', channel: 'unstable' }],
    };
    nock('https://api.upsun.com')
      .get('/projects/proj-1/environments/main/tasks')
      .reply(200, [{ id: 'task-1', stack }]);

    const [task] = await new TaskApi(client.apiConfig).listProjectsEnvironmentsTasks({
      projectId: 'proj-1',
      environmentId: 'main',
    });

    expect(task).toMatchObject({ stack });
    expect(ComposableImagesToJSON((task as ComposableBuilder).stack)).toEqual(stack);
  });

  it('should keep only the converted name of a field that the matched model defines', () => {
    expect(DomainPatchFromJSON({ is_default: true, other_field: 'kept' })).toEqual({
      isDefault: true,
      other_field: 'kept',
    });
  });

  it('should return an empty collection', async () => {
    nock('https://api.upsun.com').get('/projects/proj-1/activities').reply(200, []);

    await expect(client.activities.list('proj-1')).resolves.toEqual([]);
  });

  it('should keep the items of a collection of strings', () => {
    const permissions = ['activity:view', 'backup:create'];

    expect(ProjectPermissionsFromJSON(permissions)).toEqual(permissions);
  });
});
