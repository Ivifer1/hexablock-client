import { StandardPipelineTestAPI } from '../../support/application/standard-pipeline.test-api';

describe('Standard use-case aspect pipeline', () => {
  it('should_return_result_and_ordered_logs_when_use_case_succeeds', async () => {
    // Given (Arrange)
    const api = StandardPipelineTestAPI.create();
    api
      .givenDoublingUseCase();

    // When (Act)
    await api
      .whenExecuting();

    // Then (Assert)
    api
      .thenResultAndLogsAreReturned();
  });

  it('should_report_log_and_rethrow_when_use_case_fails', async () => {
    // Given (Arrange)
    const api = StandardPipelineTestAPI.create();
    api
      .givenFailingUseCase();

    // When (Act)
    await api
      .whenExecuting();

    // Then (Assert)
    api
      .thenErrorIsReportedLoggedAndRethrown();
  });
});
