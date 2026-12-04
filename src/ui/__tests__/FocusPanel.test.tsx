import { act, fireEvent, render, screen } from '@testing-library/react-native';

import { FocusPanel } from '../FocusPanel';

const task = { title: 'pocket goblin', projectName: 'Mega Dog', daysLate: 2 };

function setup(minutes = 25) {
  let now = 1_000_000;
  const clock = () => now;
  const props = {
    onMinutes: jest.fn(),
    onStart: jest.fn(),
    onEnd: jest.fn(),
    onClose: jest.fn(),
  };
  const advance = async (ms: number) => {
    now += ms;
    await act(async () => {
      jest.advanceTimersByTime(300);
    });
  };
  return { props, clock, advance, minutes };
}

beforeEach(() => jest.useFakeTimers());
afterEach(() => jest.useRealTimers());

describe('FocusPanel', () => {
  it('shows the task and the remembered length; - / + / presets set it', async () => {
    const { props, clock, minutes } = setup(25);
    await render(
      <FocusPanel task={task} minutes={minutes} haptics={false} now={clock} {...props} />,
    );
    expect(screen.getByText('POCKET GOBLIN')).toBeTruthy();
    expect(screen.getByText('MEGA DOG · 2D LATE')).toBeTruthy();
    expect(screen.getByText('25:00')).toBeTruthy();
    await fireEvent.press(screen.getByLabelText('More time'));
    expect(screen.getByText('30:00')).toBeTruthy();
    expect(props.onMinutes).toHaveBeenLastCalledWith(30);
    await fireEvent.press(screen.getByLabelText('Less time'));
    await fireEvent.press(screen.getByLabelText('Less time'));
    expect(screen.getByText('20 MIN')).toBeTruthy();
    await fireEvent.press(screen.getByRole('radio', { name: '5 minutes' }));
    expect(screen.getByText('05:00')).toBeTruthy();
    expect(props.onMinutes).toHaveBeenLastCalledWith(5);
  });

  it('counts down, pauses, and ends with TIME’S UP', async () => {
    const { props, clock, advance } = setup();
    await render(<FocusPanel task={task} minutes={2} haptics={false} now={clock} {...props} />);
    await fireEvent.press(screen.getByLabelText('Start 2 minute focus timer'));
    expect(props.onStart).toHaveBeenCalledWith(2);
    await advance(30_000);
    expect(screen.getByText('01:30')).toBeTruthy();

    await fireEvent.press(screen.getByText('PAUSE'));
    await advance(60_000);
    expect(screen.getByText('01:30')).toBeTruthy(); // paused: no time passes
    await fireEvent.press(screen.getByText('RESUME'));

    await advance(90_000);
    expect(screen.getByText('00:00')).toBeTruthy();
    expect(screen.getByText(/TIME'S UP/)).toBeTruthy();
    expect(props.onEnd).toHaveBeenCalledTimes(1);
    expect(props.onEnd).toHaveBeenCalledWith(true, 2);
    await fireEvent.press(screen.getByLabelText('Close focus timer'));
    expect(props.onClose).toHaveBeenCalled();
  });

  it('EXIT EARLY closes and reports the whole minutes done', async () => {
    const { props, clock, advance } = setup();
    await render(<FocusPanel task={task} minutes={25} haptics={false} now={clock} {...props} />);
    await fireEvent.press(screen.getByLabelText('Start 25 minute focus timer'));
    await advance(7 * 60_000 + 20_000);
    await fireEvent.press(screen.getByLabelText('Exit focus early'));
    expect(props.onEnd).toHaveBeenCalledWith(false, 7);
    expect(props.onClose).toHaveBeenCalled();
  });

  it('closing before START logs nothing', async () => {
    const { props, clock } = setup();
    await render(<FocusPanel task={task} minutes={25} haptics={false} now={clock} {...props} />);
    await fireEvent.press(screen.getByLabelText('Close focus timer'));
    expect(props.onClose).toHaveBeenCalled();
    expect(props.onStart).not.toHaveBeenCalled();
    expect(props.onEnd).not.toHaveBeenCalled();
  });
});
