import { runLinkageRules } from '../linkage-engine';
import { TEST_TEMPLATE } from './test-template.fixture';

function patchesFor(formData: Record<string, unknown>) {
  return runLinkageRules(TEST_TEMPLATE, formData);
}

describe('runLinkageRules', () => {
  it('shows foreignCountry when companyType is foreign', () => {
    const patches = patchesFor({ companyType: 'foreign' });
    expect(patches).toContainEqual({ field: 'foreignCountry', action: 'show' });
  });

  it('hides foreignCountry for any other company type', () => {
    const patches = patchesFor({ companyType: 'private' });
    expect(patches).toContainEqual({ field: 'foreignCountry', action: 'hide' });
  });

  it('shows and requires guarantor fields when amount exceeds 5,000,000', () => {
    const patches = patchesFor({ amount: 6000000 });
    expect(patches).toContainEqual({ field: 'guarantorName', action: 'show' });
    expect(patches).toContainEqual({ field: 'guarantorPhone', action: 'show' });
    expect(patches).toContainEqual({
      field: 'guarantorName',
      action: 'setRequired',
      required: true,
    });
    expect(patches).toContainEqual({
      field: 'guarantorPhone',
      action: 'setRequired',
      required: true,
    });
  });

  it('hides and un-requires guarantor fields at or below the threshold', () => {
    const patches = patchesFor({ amount: 5000000 });
    expect(patches).toContainEqual({ field: 'guarantorName', action: 'hide' });
    expect(patches).toContainEqual({
      field: 'guarantorName',
      action: 'setRequired',
      required: false,
    });
  });

  it('computes monthlyPayment = amount / termMonths rounded to 2 decimals', () => {
    const patches = patchesFor({ amount: 1000000, termMonths: 36 });
    expect(patches).toContainEqual({
      field: 'monthlyPayment',
      action: 'setValue',
      value: 27777.78,
    });
  });

  it('emits no compute patch when termMonths is missing (condition false, no otherwise)', () => {
    const patches = patchesFor({ amount: 1000000 });
    expect(patches.filter((patch) => patch.field === 'monthlyPayment')).toHaveLength(0);
  });

  it('computes null when amount is missing but termMonths is set', () => {
    const patches = patchesFor({ termMonths: 12 });
    expect(patches).toContainEqual({ field: 'monthlyPayment', action: 'setValue', value: null });
  });
});
