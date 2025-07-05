# Test Suite Documentation

**Status**: NOT IMPLEMENTED
**Framework**: TBD
**Coverage**: 0%

---

## Test Infrastructure Planning

This directory is reserved for future test implementation. The application currently has no automated tests.

---

## Recommended Testing Strategy

### Unit Tests

**Framework**: Jest or Mocha
**Coverage Target**: 70%+

**Test Targets**:

- Layout calculation functions (setHorizontalLayout, setVerticalLayout, setGridLayout, etc.)
- LLM configuration management (setActiveLLM, getActiveLLMsForLayout)
- IPC message handlers (changeLayout, maximizeView, restoreLayout)
- Window bounds calculations with BODY_PAD and CTRL_BAR_H constants

### Integration Tests

**Framework**: Spectron (deprecated) or WebdriverIO

**Test Targets**:

- BrowserView creation and positioning
- Session partition isolation
- Keyboard shortcuts and menu actions
- Layout switching and persistence
- Window management (minimize, maximize, close)

### End-to-End Tests

**Framework**: Playwright or Puppeteer

**Test Scenarios**:

1. Launch application and verify UI loads
2. Switch between all 6 layout modes
3. Maximize and restore individual AI views
4. Change active LLM in config panel
5. Verify each AI service loads correctly
6. Test keyboard shortcuts
7. Test context menu actions (copy, paste, force paste)
8. Verify session persistence across restarts

### Visual Regression Tests

**Framework**: Percy or Chromatic

**Coverage**:

- All layout modes screenshots
- Config panel states
- Dark theme consistency
- Glass morphism effects

---

## Test Setup Instructions (Future)

### Installation

```bash
# Install testing dependencies (when implemented)
npm install --save-dev jest spectron @testing-library/react
```

### Running Tests

```bash
# Run all tests
npm test

# Run tests in watch mode
npm run test:watch

# Run tests with coverage
npm run test:coverage

# Run specific test file
npm test -- layout.test.js
```

### CI/CD Integration

The GitHub Actions workflow (`.github/workflows/ci.yml`) already runs `npm test`. Once tests are implemented, they will execute automatically on push/PR.

---

## Priority Test Cases

### P0 - Critical (Must Test Before v1.1)

- [ ] All 6 layout modes render correctly
- [ ] BrowserView positioning calculations are accurate
- [ ] Session isolation prevents cross-AI data leakage
- [ ] Window controls (minimize, maximize, close) work on all platforms
- [ ] Keyboard shortcuts trigger correct actions

### P1 - High Priority

- [ ] Config panel updates active LLMs correctly
- [ ] Layout state persists across app restarts
- [ ] Force paste functionality works
- [ ] Scrollbar theming applies to all BrowserViews
- [ ] Application menu renders and functions

### P2 - Medium Priority

- [ ] Memory usage stays within acceptable limits
- [ ] Application launches in <3 seconds
- [ ] BrowserViews don't flicker during layout switches
- [ ] Context menu appears at correct position
- [ ] All run scripts execute without errors

### P3 - Low Priority

- [ ] Custom scrollbar CSS injection works
- [ ] Window transparency and glass effects render
- [ ] Drag handle allows window movement
- [ ] Off-screen view positioning for hidden views

---

## Test Data & Fixtures

### Mock LLM Configuration

```javascript
const mockLLMConfig = {
  testAI1: { url: "http://localhost:8001", name: "Test AI 1" },
  testAI2: { url: "http://localhost:8002", name: "Test AI 2" },
  testAI3: { url: "http://localhost:8003", name: "Test AI 3" },
  testAI4: { url: "http://localhost:8004", name: "Test AI 4" },
};
```

### Expected Layout Dimensions

```javascript
// For 1920x1080 window with BODY_PAD=16, VIEW_TOP=64
const expectedBounds = {
  horizontal: [
    { x: 16, y: 64, width: 626, height: 1000 }, // View 1
    { x: 658, y: 64, width: 626, height: 1000 }, // View 2
    { x: 1298, y: 64, width: 626, height: 1000 }, // View 3
  ],
  // ... other layouts
};
```

---

## Code Coverage Goals

**Phase 1** (v1.1): 50% coverage
**Phase 2** (v1.2): 70% coverage
**Phase 3** (v2.0): 85% coverage

**Excluded from Coverage**:

- Build configuration files
- Legacy Python scripts in `/scripts`
- Generated files

---

## Continuous Testing

### Local Development

- Use `npm run test:watch` during development
- Run full suite before commits
- Verify all tests pass before opening PR

### CI Pipeline

- Tests run on every push to main/master
- PR merge blocked if tests fail
- Coverage reports uploaded to Codecov (future)

---

## Testing Tools & Resources

**Recommended Stack**:

- **Test Runner**: Jest
- **E2E Framework**: Playwright
- **Mocking**: Sinon.js
- **Assertions**: Chai or Jest expect
- **Coverage**: Istanbul/nyc

**Documentation**:

- Electron Testing Guide: https://www.electronjs.org/docs/latest/tutorial/automated-testing
- Jest Documentation: https://jestjs.io/docs/getting-started
- Playwright Electron: https://playwright.dev/docs/api/class-electron

---

**Created**: 2026-02-13
**Status**: Planning Phase
**Next Action**: Implement basic layout calculation unit tests
