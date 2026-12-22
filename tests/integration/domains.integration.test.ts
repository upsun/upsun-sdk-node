import { DEFAULT_UPSUN_CONFIG, UpsunClient } from '../../src/upsun.js';

const {
  UPSUN_CLI_TOKEN: apiKey,
  UPSUN_E2E_PROJECT_ID: projectId = '',
  UPSUN_E2E_ENVIRONMENT_ID: environmentId = '',
  UPSUN_E2E_DOMAIN: ownedDomain = '',
} = process.env;

const describeWithRealApi =
  apiKey && projectId && environmentId && ownedDomain ? describe : describe.skip;

describeWithRealApi('Domains on the real API', () => {
  const client = new UpsunClient({ ...DEFAULT_UPSUN_CONFIG, apiKey });
  const prefix = `sdk-node-${Date.now()}`;
  const productionDomain = `${prefix}.${ownedDomain}`;
  const replacementDomain = `${prefix}-env.${ownedDomain}`;
  const cleanups: (() => Promise<unknown>)[] = [];

  // The replacement domain depends on the production domain: delete it first.
  afterAll(async () => {
    const errors: unknown[] = [];
    for (const cleanup of cleanups.reverse()) {
      await cleanup().catch(error => errors.push(error));
    }
    if (errors.length > 0) {
      throw new AggregateError(errors, `Delete the ${prefix} domains manually`);
    }
  }, 60_000);

  it('adds a domain that replaces a production domain in an environment', async () => {
    await client.projects.addDomain(projectId, productionDomain);
    cleanups.push(() => client.projects.deleteDomain(projectId, productionDomain));

    await client.environments.addDomain(
      projectId,
      environmentId,
      replacementDomain,
      undefined,
      undefined,
      productionDomain,
    );
    cleanups.push(() =>
      client.environments.deleteDomain(projectId, environmentId, replacementDomain),
    );

    const domain = await client.environments.getDomain(projectId, environmentId, replacementDomain);
    expect(domain).toMatchObject({
      type: 'replacement',
      name: replacementDomain,
      replacementFor: productionDomain,
    });
  }, 60_000);
});
