import { ContinuousProfilingTask } from '../../../src/core/tasks/continuous-profiling.js';
import { UpsunClient } from '../../../src/upsun.js';
import { Configuration } from '../../../src/core/runtime.js';

jest.mock('../../../src/upsun');

describe('ContinuousProfilingTask', () => {
  let task: ContinuousProfilingTask;
  let fetchApi: jest.Mock;
  let responseBody: BodyInit;
  let responseType: string;

  // The generated API runs for real: only the network call is faked, so the tests check the sent URL.
  const sentUrl = (): URL => new URL(fetchApi.mock.calls[0][0]);

  const flamebearer = {
    version: 1,
    flamebearer: { names: ['total', 'main'], levels: [[0, 10, 0, 0]], numTicks: 10, maxSelf: 10 },
    metadata: { format: 'single', units: 'samples', name: 'cpu' },
    _profile_type: 'cpu',
    _sample_unit: 'nanoseconds',
  };

  beforeEach(() => {
    responseBody = JSON.stringify({});
    responseType = 'application/json';
    fetchApi = jest
      .fn()
      .mockImplementation(
        async () =>
          new Response(responseBody, { status: 200, headers: { 'Content-Type': responseType } }),
      );
    const client = {
      apiConfig: new Configuration({ basePath: 'https://api.example.com', fetchApi }),
    } as unknown as UpsunClient;
    task = new ContinuousProfilingTask(client);
  });

  describe('listApplications', () => {
    it('should call GET /continuous-profiling with the time range', async () => {
      responseBody = JSON.stringify({
        applications: { app: { name: 'app', profile_types: {}, languages: ['php'] } },
      });

      const result = await task.listApplications('proj-1', 'main', {
        from: 1700000000,
        to: 1700003600,
      });

      const url = sentUrl();
      expect(url.pathname).toBe('/projects/proj-1/environments/main/continuous-profiling');
      expect(url.searchParams.get('from')).toBe('1700000000');
      expect(url.searchParams.get('to')).toBe('1700003600');
      expect(Object.keys(result.applications)).toEqual(['app']);
    });

    it('should require a project ID', async () => {
      await expect(task.listApplications('', 'main')).rejects.toThrow('Project ID is required');
      expect(fetchApi).not.toHaveBeenCalled();
    });

    it('should require an environment ID', async () => {
      await expect(task.listApplications('proj-1', '')).rejects.toThrow(
        'Environment ID is required',
      );
      expect(fetchApi).not.toHaveBeenCalled();
    });
  });

  describe('timeline', () => {
    it('should call GET /continuous-profiling/app/{app} with the filters', async () => {
      responseBody = JSON.stringify({ points: [{ timestamp: 1700000000, value: 42 }] });

      const result = await task.timeline('proj-1', 'main', 'my-app', {
        from: 1700000000,
        to: 1700003600,
        profileType: 'cpu',
        runtime: ['php'],
        runtimeMode: 1,
      });

      const url = sentUrl();
      expect(url.pathname).toBe(
        '/projects/proj-1/environments/main/continuous-profiling/app/my-app',
      );
      expect(url.searchParams.get('from')).toBe('1700000000');
      expect(url.searchParams.get('profile_type')).toBe('cpu');
      expect(url.searchParams.getAll('runtime[]')).toEqual(['php']);
      expect(url.searchParams.get('runtime_mode')).toBe('1');
      expect(result.points[0].value).toBe(42);
    });

    it('should require a project ID', async () => {
      await expect(task.timeline('', 'main', 'my-app')).rejects.toThrow('Project ID is required');
      expect(fetchApi).not.toHaveBeenCalled();
    });

    it('should require an environment ID', async () => {
      await expect(task.timeline('proj-1', '', 'my-app')).rejects.toThrow(
        'Environment ID is required',
      );
      expect(fetchApi).not.toHaveBeenCalled();
    });

    it('should require an application', async () => {
      await expect(task.timeline('proj-1', 'main', '')).rejects.toThrow(
        'Application ID is required',
      );
      expect(fetchApi).not.toHaveBeenCalled();
    });
  });

  describe('filters', () => {
    it('should call GET /continuous-profiling/app/{app}/filter with the profile type', async () => {
      responseBody = JSON.stringify({
        fields: { runtime: { distinct_values: 1, values: [{ value: 'php' }] } },
      });

      const result = await task.filters('proj-1', 'main', 'my-app', { profileType: 'wall-time' });

      const url = sentUrl();
      expect(url.pathname).toBe(
        '/projects/proj-1/environments/main/continuous-profiling/app/my-app/filter',
      );
      expect(url.searchParams.get('profile_type')).toBe('wall-time');
      expect(result.fields.runtime.values).toHaveLength(1);
    });

    it('should require a project ID', async () => {
      await expect(task.filters('', 'main', 'my-app')).rejects.toThrow('Project ID is required');
      expect(fetchApi).not.toHaveBeenCalled();
    });

    it('should require an environment ID', async () => {
      await expect(task.filters('proj-1', '', 'my-app')).rejects.toThrow(
        'Environment ID is required',
      );
      expect(fetchApi).not.toHaveBeenCalled();
    });

    it('should require an application', async () => {
      await expect(task.filters('proj-1', 'main', '')).rejects.toThrow(
        'Application ID is required',
      );
      expect(fetchApi).not.toHaveBeenCalled();
    });
  });

  describe('merge', () => {
    it('should return the flamebearerv2 model when no format is given', async () => {
      responseBody = JSON.stringify(flamebearer);

      const result = await task.merge('proj-1', 'main', 'my-app');

      const url = sentUrl();
      expect(url.pathname).toBe(
        '/projects/proj-1/environments/main/continuous-profiling/app/my-app/merge',
      );
      expect(url.searchParams.get('out')).toBe('flamebearerv2');
      expect(result.format).toBe('flamebearerv2');
      if (result.format !== 'flamebearerv2') throw new Error('unexpected format');
      expect(result.data.flamebearer.names).toEqual(['total', 'main']);
      expect(result.data.profileType).toBe('cpu');
    });

    it('should return the pprof bytes as they came', async () => {
      const bytes = new Uint8Array([0x1f, 0x8b, 0x08, 0x00, 0xff, 0x00]);
      responseBody = bytes;
      responseType = 'application/octet-stream';

      const result = await task.merge('proj-1', 'main', 'my-app', { out: 'pprof' });

      expect(sentUrl().searchParams.get('out')).toBe('pprof');
      expect(result).toEqual({ format: 'pprof', data: bytes });
    });

    it('should return the dot graph as text', async () => {
      responseBody = 'digraph "cpu" { N1 -> N2 }';
      responseType = 'text/vnd.graphviz';

      const result = await task.merge('proj-1', 'main', 'my-app', { out: 'dot' });

      expect(sentUrl().searchParams.get('out')).toBe('dot');
      expect(result).toEqual({ format: 'dot', data: 'digraph "cpu" { N1 -> N2 }' });
    });

    it('should send the filters with the format', async () => {
      responseBody = JSON.stringify(flamebearer);

      await task.merge('proj-1', 'main', 'my-app', {
        out: 'flamebearerv2',
        from: 1700000000,
        profileType: 'cpu',
      });

      const url = sentUrl();
      expect(url.searchParams.get('from')).toBe('1700000000');
      expect(url.searchParams.get('profile_type')).toBe('cpu');
    });

    it('should reject with a SyntaxError when the flamebearerv2 body is not JSON', async () => {
      responseBody = 'not json';

      await expect(task.merge('proj-1', 'main', 'my-app')).rejects.toThrow(SyntaxError);
    });

    it('should reject an unsupported output format before the request', async () => {
      // Plain JS callers are not limited by the TypeScript type of `out`.
      const params = { out: 'json' } as any;

      await expect(task.merge('proj-1', 'main', 'my-app', params)).rejects.toThrow(
        'Unsupported output format: json',
      );
      expect(fetchApi).not.toHaveBeenCalled();
    });

    it('should require a project ID', async () => {
      await expect(task.merge('', 'main', 'my-app')).rejects.toThrow('Project ID is required');
      expect(fetchApi).not.toHaveBeenCalled();
    });

    it('should require an environment ID', async () => {
      await expect(task.merge('proj-1', '', 'my-app')).rejects.toThrow(
        'Environment ID is required',
      );
      expect(fetchApi).not.toHaveBeenCalled();
    });

    it('should require an application', async () => {
      await expect(task.merge('proj-1', 'main', '')).rejects.toThrow('Application ID is required');
      expect(fetchApi).not.toHaveBeenCalled();
    });
  });
});
