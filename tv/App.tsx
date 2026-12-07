import { useState } from 'react'
import { Pressable, Text, View, useTVEventHandler } from 'react-native'

// Phase 0 check that the remote reaches the app; replaced by the real screens in Phase 2.
export default function App() {
  const [lastKey, setLastKey] = useState('none')

  useTVEventHandler((event) => setLastKey(event.eventType))

  return (
    <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
      {/* Android TV delivers remote keys only while a view has focus. */}
      <Pressable hasTVPreferredFocus>
        <Text>Last remote key: {lastKey}</Text>
      </Pressable>
    </View>
  )
}
