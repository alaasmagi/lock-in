import { render, screen } from '@testing-library/react-native'
import { AccessibilityInfo, Animated } from 'react-native'
import { color, radius } from '../theme/tokens'
import { Skeleton, SkeletonLine } from './Skeleton'

describe('Skeleton', () => {
  afterEach(() => jest.restoreAllMocks())

  it('draws the stub in the skeleton colour, rounded by default', async () => {
    await render(<Skeleton width={120} height={20} />)

    expect(screen.getByTestId('skeleton')).toHaveStyle({ width: 120, height: 20, borderRadius: radius.full, backgroundColor: color.skeletonBase })
  })

  it('shimmers unless reduced motion is on', async () => {
    const loop = jest.spyOn(Animated, 'loop')
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(false)
    await render(<Skeleton width={120} height={20} />)
    expect(loop).toHaveBeenCalledTimes(1)
  })

  it('stays static under reduced motion', async () => {
    const loop = jest.spyOn(Animated, 'loop')
    jest.spyOn(AccessibilityInfo, 'isReduceMotionEnabled').mockResolvedValue(true)
    await render(<Skeleton width={120} height={20} />)
    expect(loop).not.toHaveBeenCalled()
  })

  it('takes the line height of the text it stands in for, with a 3/4 stub', async () => {
    await render(<SkeletonLine text={{ fontSize: 32, lineHeight: 40 }} width={200} />)

    expect(screen.getByTestId('skeleton')).toHaveStyle({ width: 200, height: 24 })
  })
})
