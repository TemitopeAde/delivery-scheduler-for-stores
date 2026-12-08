import React from 'react';
import { Link } from 'react-router-dom';
import { dashboard } from '@wix/dashboard';
import { Box, Button, Loader, Text } from '@wix/design-system';
import { Check, ChevronDown, ChevronRight, ChevronUp } from 'lucide-react';
import { api } from './dashboard-api';
import type { SetupChecklistId } from '../../../../lib/setup-checklist';

const checklist = [
  { id: 'checkout', label: 'Add the scheduler to checkout', to: '/guide' },
  { id: 'hours', label: 'Set store hours and timezone', to: '/settings' },
  { id: 'methods', label: 'Configure delivery and pickup', to: '/settings' },
  { id: 'rules', label: 'Set scheduling rules', to: '/settings' },
  { id: 'enabled', label: 'Enable scheduling', to: '/settings' },
  { id: 'order-fields', label: 'Configure order fields', to: '/guide' },
  { id: 'test', label: 'Test checkout and review an order', to: '/orders' },
] as const satisfies ReadonlyArray<{ id: SetupChecklistId; label: string; to: string }>;

export function SetupChecklist() {
  const [state, setState] = React.useState(() => ({
    checked: [] as SetupChecklistId[],
    open: true,
    loading: true,
    saving: false,
    error: false,
  }));
  const completeCount = state.checked.length;

  React.useEffect(() => {
    let active = true;
    api.getSetupChecklist()
      .then(({ completed }) => {
        if (!active) return;
        setState((current) => ({
          ...current,
          checked: completed,
          open: completed.length < checklist.length,
          loading: false,
          error: false,
        }));
      })
      .catch((error) => {
        console.error('Setup checklist load failed', error);
        if (active) setState((current) => ({ ...current, loading: false, error: true }));
      });
    return () => { active = false; };
  }, []);

  const setItemChecked = async (id: SetupChecklistId, value: boolean) => {
    const previous = state.checked;
    const completed = value ? [...new Set([...previous, id])] : previous.filter((item) => item !== id);
    const allDone = completed.length === checklist.length;
    setState((current) => ({
      ...current,
      checked: completed,
      open: value && allDone ? false : !value ? true : current.open,
      saving: true,
      error: false,
    }));
    try {
      const result = await api.saveSetupChecklist(completed);
      setState((current) => ({ ...current, checked: result.completed, saving: false }));
    } catch (error) {
      console.error('Setup checklist save failed', error);
      setState((current) => ({ ...current, checked: previous, open: true, saving: false, error: true }));
      dashboard.showToast({ message: 'Could not save checklist progress. Try again.', type: 'error' });
    }
  };

  const reload = async () => {
    setState((current) => ({ ...current, loading: true, error: false }));
    try {
      const { completed } = await api.getSetupChecklist();
      setState((current) => ({
        ...current,
        checked: completed,
        open: completed.length < checklist.length,
        loading: false,
      }));
    } catch (error) {
      console.error('Setup checklist load failed', error);
      setState((current) => ({ ...current, loading: false, error: true }));
    }
  };

  const checkedItems = new Set(state.checked);

  return (
    <aside className="setup-checklist-float" aria-label="Setup checklist">
      <div id="setup-checklist-panel" className="setup-checklist-panel" hidden={!state.open}>
        {state.open && (
          <>
            <div className="setup-checklist-header">
              <h2>Setup checklist</h2>
              <p>{completeCount} of {checklist.length} complete</p>
              <progress value={completeCount} max={checklist.length} aria-label="Setup progress" />
            </div>
            <div className="setup-checklist-body">
              <div className="setup-checklist-items">
                {checklist.map(({ id, label, to }, index) => (
                  <div className={`setup-checklist-item${checkedItems.has(id) ? ' is-complete' : ''}`} key={id}>
                    <Link className="setup-checklist-item-link" to={to}>
                      <span className="setup-checklist-step" aria-hidden="true">{checkedItems.has(id) ? <Check size={15} /> : index + 1}</span>
                      <span className="setup-checklist-item-title">{label}</span>
                      <ChevronRight className="setup-checklist-item-arrow" size={17} aria-hidden="true" />
                    </Link>
                    <button
                      type="button"
                      className="setup-checklist-complete"
                      disabled={state.loading || state.saving || state.error}
                      onClick={() => void setItemChecked(id, !checkedItems.has(id))}
                      aria-label={checkedItems.has(id) ? `Mark “${label}” as not done` : `Mark “${label}” as done`}
                    >
                      {checkedItems.has(id) ? 'Completed · Undo' : 'Mark as done'}
                    </button>
                  </div>
                ))}
              </div>
              {state.loading && <Loader size="tiny" />}
              {state.error && (
                <Box direction="vertical" gap="SP2">
                  <Text size="small" skin="error">Checklist progress could not be loaded or saved.</Text>
                  <Button size="small" priority="secondary" onClick={() => void reload()}>Retry</Button>
                </Box>
              )}
              <Link className="setup-checklist-guide-link" to="/guide">Open setup guide</Link>
            </div>
          </>
        )}
      </div>
      <Button
        className="setup-checklist-toggle"
        skin="light"
        priority="secondary"
        size="medium"
        onClick={() => setState((current) => ({ ...current, open: !current.open }))}
        aria-expanded={state.open}
        aria-controls="setup-checklist-panel"
      >
        <span className="setup-checklist-toggle-count">{completeCount}/{checklist.length}</span>
        <span className="setup-checklist-toggle-label">Setup checklist</span>
        <span className="setup-checklist-toggle-icon" aria-hidden="true">{state.open ? <ChevronDown size={17} /> : <ChevronUp size={17} />}</span>
      </Button>
    </aside>
  );
}
