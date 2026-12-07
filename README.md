
# AI/LLM Testing & Evaluation Framework

## Project Overview

An automated AI testing framework designed to evaluate Large
Language Model (LLM) responses using Playwright, TypeScript,
and Ollama.

The framework evaluates response accuracy, policy compliance,
structured output validity, and decision consistency across
multiple executions.

It demonstrates practical AI quality engineering techniques
and identifies genuine model failures through automated testing.

## Technology Stack

| Technology | Purpose |
|---|---|
| Playwright | Test automation and API testing |
| TypeScript | Framework development |
| Ollama | Local LLM execution and API integration |
| Llama 3.2 (1B) | Language model under evaluation |
| JSON | Test datasets and evaluation reports |
| Node.js | Runtime environment |
| Git & GitHub | Version control |

## Key Features

- Local LLM integration through Ollama REST API
- Mock chatbot testing
- Data-driven AI evaluation
- Mathematical reasoning validation
- Business policy compliance testing
- Structured JSON response validation
- Reusable evaluation utilities
- Repeated LLM evaluations
- Decision accuracy and consistency metrics
- Custom Playwright evaluation reporter
- Retry history tracking
- Raw AI response attachments
- Missing and invalid evaluation handling
- Parallel test execution support
- Strict TypeScript validation

## Framework Architecture

```mermaid
flowchart TD
    A[Test Datasets] --> B[Playwright Tests]
    B --> C[Ollama API Client]
    C --> D[Llama 3.2 Model]
    D --> E[AI Response]
    E --> F[Response Validation]
    F --> G[Playwright Assertions]
    F --> H[Evaluation Attachments]
    H --> I[Custom Evaluation Reporter]
    I --> J[JSON Evaluation Summary]
    G --> K[HTML Test Report]
```

## Project Structure

```text
ai-llm-testing-framework/
├── clients/
├── datasets/
├── evaluators/
├── mocks/
├── reporters/
├── tests/
├── playwright.config.ts
├── tsconfig.json
├── package.json
├── package-lock.json
├── .gitignore
└── README.md
```

## Test Coverage

### Mock Chatbot Testing

- Keyword-based response validation
- Case-insensitive evaluation
- Unknown question handling
- Incorrect response detection

### Mathematical Reasoning

- Addition
- Subtraction
- Multiplication
- Division
- Exponentiation

### Business Policy Evaluation

- Valid return requests
- Invalid return requests
- Unknown policy information
- Incorrect AI decisions
- Structured response validation

### Framework Validation

- Evaluator unit tests
- Custom reporter tests
- Missing evaluation attachments
- Invalid evaluation attachments
- Retry history handling
- Repeated execution handling

## AI Evaluation Metrics

The framework measures:

- Decision accuracy
- Decision consistency
- Passed and failed evaluations
- Per-scenario performance
- Actual decision distribution
- Unavailable evaluations
- Retry history

Decision accuracy is calculated as:

Correct decisions / Evaluated decisions × 100

Consistency measures how frequently the model produces
its most common decision across repeated evaluations.

## Sample Evaluation Results

The following results were observed during an experiment
using Llama 3.2 1B, with three scenarios executed five
times each.

| Scenario | Passed | Failed | Pass Rate |
|---|---:|---:|---:|
| Valid return request | 0 | 5 | 0% |
| Invalid return request | 4 | 1 | 80% |
| Unknown policy question | 1 | 4 | 20% |
| Total | 5 | 10 | 33.33% |

### Key Findings

- The model sometimes incorrectly rejects valid return requests.
- Correct decisions may contain incorrect explanations.
- Valid JSON responses do not guarantee accurate AI decisions.
- Repeated evaluations reveal inconsistent model behavior.
- Prompt changes do not always improve model performance.

These results represent a limited experiment and should not
be interpreted as the overall accuracy of Llama 3.2.

Genuine model failures are intentionally preserved to
demonstrate the framework's defect detection capabilities.

## Getting Started

### Prerequisites

- Node.js and npm
- Git
- Ollama

### Install Dependencies

```bash
npm ci
```

### Download the LLM

```bash
ollama pull llama3.2:1b
```

Ensure Ollama is running locally before executing
real LLM tests.

### Run All Tests

```bash
npx playwright test --workers=1
```

### Run Policy Evaluation Tests

```bash
npx playwright test tests/realPolicyEvaluation.spec.ts --workers=1
```

### Run Repeated Evaluations

```bash
npx playwright test tests/realPolicyEvaluation.spec.ts --repeat-each=5 --workers=1
```

### TypeScript Validation

```bash
npx tsc --noEmit
```

### View HTML Report

```bash
npx playwright show-report
```

## Evaluation Reporting

The custom reporter generates a structured JSON report at:

```text
reports/evaluation-summary.json
```

The report captures evaluation outcomes, expected and actual
decisions, AI explanations, accuracy metrics, and repeated
execution results.

Generated reports are excluded from version control.

## Current Limitations

- Rule-based evaluators have limited semantic understanding.
- Small language models may produce inconsistent responses.
- Decision accuracy does not guarantee explanation correctness.
- Evaluation results depend on the model, prompts, and dataset.
- Real LLM tests require a running Ollama service.

## Future Enhancements

- Advanced hallucination detection
- Groundedness evaluation
- Prompt-injection and safety testing
- Semantic response evaluation
- LLM-as-a-Judge evaluation
- Multi-model comparison
- GitHub Actions CI/CD integration
- Advanced evaluation dashboards

## Author

Dilushi Ranasinghe

QA Engineer | Test Automation | AI Quality Engineering
