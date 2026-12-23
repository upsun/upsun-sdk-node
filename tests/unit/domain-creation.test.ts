import nock from 'nock';
import { UpsunClient } from '../../src/upsun.js';

const PROJECT_DOMAINS = '/projects/project-1/domains';
const ENVIRONMENT_DOMAINS = '/projects/project-1/environments/staging/domains';

describe('Domain creation request', () => {
  let client: UpsunClient;
  let sentBody: unknown;

  const acceptDomainOn = (path: string) =>
    nock('https://api.upsun.com')
      .post(path, body => {
        sentBody = body;
        return true;
      })
      .reply(202, { status: 'Accepted', code: 202 });

  beforeEach(() => {
    sentBody = undefined;
    client = new UpsunClient();
    client.setBearerToken('test-token');
  });

  it('sends the replaced domain when domains.add targets an environment', async () => {
    acceptDomainOn(ENVIRONMENT_DOMAINS);

    await client.domains.add(
      'project-1',
      'staging.example.com',
      undefined,
      undefined,
      'www.example.com',
      'staging',
    );

    expect(sentBody).toEqual({ name: 'staging.example.com', replacement_for: 'www.example.com' });
  });

  it('sends the replaced domain and the attributes from environments.addDomain', async () => {
    acceptDomainOn(ENVIRONMENT_DOMAINS);

    await client.environments.addDomain(
      'project-1',
      'staging',
      'staging.example.com',
      { cdn: 'enabled' },
      undefined,
      'www.example.com',
    );

    expect(sentBody).toEqual({
      name: 'staging.example.com',
      attributes: { cdn: 'enabled' },
      replacement_for: 'www.example.com',
    });
  });

  // The API refuses this pair: the caller must see that error, not a field that disappears.
  it('sends both isDefault and replacementFor when the caller gives both', async () => {
    acceptDomainOn(ENVIRONMENT_DOMAINS);

    await client.domains.add(
      'project-1',
      'staging.example.com',
      undefined,
      false,
      'www.example.com',
      'staging',
    );

    expect(sentBody).toEqual({
      name: 'staging.example.com',
      is_default: false,
      replacement_for: 'www.example.com',
    });
  });

  // An empty string is often an unset variable: the caller must see the error of the API.
  it('sends an empty replacementFor', async () => {
    acceptDomainOn(ENVIRONMENT_DOMAINS);

    await client.domains.add(
      'project-1',
      'staging.example.com',
      undefined,
      undefined,
      '',
      'staging',
    );

    expect(sentBody).toEqual({ name: 'staging.example.com', replacement_for: '' });
  });

  it('sends the attributes and the default flag of a production domain', async () => {
    acceptDomainOn(PROJECT_DOMAINS);

    await client.projects.addDomain('project-1', 'www.example.com', { cdn: 'enabled' }, true);

    expect(sentBody).toEqual({
      name: 'www.example.com',
      attributes: { cdn: 'enabled' },
      is_default: true,
    });
  });

  it.each([
    ['www.example.com', undefined],
    ['www.example.com', ''],
    ['', undefined],
  ])(
    'refuses replacementFor %p before a request when the environment is %p',
    async (replacementFor, environmentId) => {
      const request = acceptDomainOn(PROJECT_DOMAINS);

      await expect(
        client.domains.add(
          'project-1',
          'staging.example.com',
          undefined,
          undefined,
          replacementFor,
          environmentId,
        ),
      ).rejects.toThrow('Environment ID is required when replacementFor is set');

      expect(request.isDone()).toBe(false);
      nock.cleanAll();
    },
  );
});
