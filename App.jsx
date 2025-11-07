import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Animated,
  UIManager,
  Platform,
  ScrollView,
  useColorScheme,
} from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import Sound from 'react-native-sound';

if (Platform.OS === 'android' && UIManager.setLayoutAnimationEnabledExperimental) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

try {
  Sound.setCategory && Sound.setCategory('Playback');
} catch (e) {}

export default function App() {
  const [expression, setExpression] = useState('');
  const [result, setResult] = useState('');
  const [history, setHistory] = useState([]);
  const [theme, setTheme] = useState('light');

  const fadeAnim = new Animated.Value(1);
  const systemTheme = useColorScheme();

  useEffect(() => {
    setTheme(systemTheme || 'light');
  }, [systemTheme]);

  const toggleTheme = () => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'));

  const playSound = () => {
    try {
      const click = new Sound('click', Sound.MAIN_BUNDLE, (error) => {
        if (error) return;
        click.play(() => click.release());
      });
    } catch (e) {}
  };

  const saveToHistory = async (newEntry) => {
    try {
      const updatedHistory = [newEntry, ...history].slice(0, 5);
      setHistory(updatedHistory);
      await AsyncStorage.setItem('calcHistory', JSON.stringify(updatedHistory));
    } catch (e) {
      console.error('Failed to save history', e);
    }
  };

  useEffect(() => {
    (async () => {
      try {
        const stored = await AsyncStorage.getItem('calcHistory');
        if (stored) setHistory(JSON.parse(stored));
      } catch (e) {}
    })();
  }, []);

  const safeEvaluate = (exp) => {
  exp = exp.trim();

  
  exp = exp.replace(/(\d+(\.\d+)?)\s*%/g, '($1/100)');

  if (/(\d+)\^$/.test(exp)) exp = exp + '2';
  if (exp === '' || /[+\-*/^÷×.]$/.test(exp)) {   
    throw new Error('Incomplete expression');
  }

  let e = exp
    .replace(/÷/g, '/')
    .replace(/×/g, '*')
    .replace(/√\s*\(([^)]+)\)/g, 'Math.sqrt($1)')
    .replace(/√\s*([0-9.]+)/g, 'Math.sqrt($1)');

  
  e = e.replace(/([0-9.]+)\s*([\+\-\*\/])\s*\(?([0-9.]+)\/100\)?/g, (_, a, op, b) => {
    return `${a}${op}(${a}*${b}/100)`;
  });

  const powPattern = /(\([^\(\)]+\)|\d+(\.\d+)?)(\s*\^\s*)(\([^\(\)]+\)|\d+(\.\d+)?)/;

  let iterations = 0;
  while (e.includes('^') && iterations < 50) {
    const match = e.match(powPattern);
    if (!match) break;
    e = e.replace(powPattern, 'Math.pow($1,$4)');
    iterations++;
  }

  return eval(e);
};



  const calculate = () => {
    try {
      const final = safeEvaluate(expression);
      if (
        typeof final === 'number' &&
        !Number.isNaN(final) &&
        final !== Infinity &&
        final !== -Infinity
      ) {
        setResult(String(final));
        saveToHistory(`${expression} = ${final}`);
      } else {
        setResult('Error');
      }
    } catch (e) {
      setResult('Error');
    }
  };

  const handlePress = (val) => {
    playSound();
    if (val === 'C') {
      setExpression('');
      setResult('');
    } else if (val === '=') {
      calculate();
    } else if (val === '⌫') {
      setExpression((prev) => prev.slice(0, -1));
    } else {
      setExpression((prev) => prev + val);
    }
  };

  const buttons = [
    ['C', '⌫', '%', '/'],
    ['7', '8', '9', '*'],
    ['4', '5', '6', '-'],
    ['1', '2', '3', '+'],
    ['√', '0', '.', '^'],
  ];

  const isDark = theme === 'dark';
  const themedStyles = isDark ? darkStyles : styles;

  return (
    <View style={themedStyles.container}>
      <TouchableOpacity style={themedStyles.themeToggle} onPress={toggleTheme}>
        <Text style={themedStyles.themeText}>
          {isDark ? '🌝 Light Mode' : '🌚 Dark Mode'}
        </Text>
      </TouchableOpacity>

      <View style={themedStyles.display}>
        <Text style={themedStyles.expression}>{expression || '0'}</Text>
        <Animated.Text style={[themedStyles.result, { opacity: fadeAnim }]}>
          {result || ''}
        </Animated.Text>
      </View>

      {buttons.map((row, rIdx) => (
        <View key={rIdx} style={themedStyles.row}>
          {row.map((btn) => (
            <TouchableOpacity
              key={btn}
              style={[
                themedStyles.button,
                btn === 'C' && themedStyles.clearButton,
                btn === '⌫' && themedStyles.deleteButton,
                btn === '^' && themedStyles.powerButton,
              ]}
              onPress={() => handlePress(btn)}>
              <Text style={themedStyles.buttonText}>{btn}</Text>
            </TouchableOpacity>
          ))}
        </View>
      ))}

      <View style={themedStyles.equalRow}>
        <TouchableOpacity
          style={[themedStyles.equalButton]}
          onPress={() => handlePress('=')}>
          <Text style={[themedStyles.equalText]}>=</Text>
        </TouchableOpacity>
      </View>

      <View style={themedStyles.historyContainer}>
        <Text style={themedStyles.historyTitle}>History Section</Text>
        <ScrollView
          style={themedStyles.historyScroll}
          contentContainerStyle={{ paddingBottom: 6 }}>
          {history.length === 0 ? (
            <Text style={themedStyles.noHistory}>No history yet</Text>
          ) : (
            history.map((h, i) => (
              <View key={i} style={themedStyles.historyItemContainer}>
                <Text style={themedStyles.historyItemText}>{h}</Text>
              </View>
            ))
          )}
        </ScrollView>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#ffe6f0',
    paddingTop: 56,
    alignItems: 'center',
  },
  themeToggle: {
    alignSelf: 'flex-end',
    marginRight: 20,
    marginBottom: 8,
  },
  themeText: {
    fontSize: 16,
    color: '#c00261',
    fontWeight: '600',
  },
  display: {
    width: '92%',
    backgroundColor: '#fffafb',
    borderRadius: 24,
    padding: 10,
    marginBottom: 16,
    shadowColor: '#090809',
    shadowOpacity: 0.4,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  expression: {
    fontSize: 32,
    color: '#c00261',
    textAlign: 'right',
    fontWeight: '600',
  },
  result: {
    fontSize: 36,
    color: '#ad1457',
    textAlign: 'right',
    fontWeight: '800',
    marginTop: 8,
  },
  row: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    width: '92%',
    marginBottom: 12,
  },
  button: {
    backgroundColor: '#f8528f',
    width: 85,
    height: 60,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
    elevation: 4,
  },
  powerButton: { backgroundColor: '#f8528f' },
  clearButton: { backgroundColor: '#f12267' },
  deleteButton: { backgroundColor: '#ff4fa3' },
  buttonText: {
    fontSize: 30,
    color: '#080808',
    fontWeight: '900',
  },
  equalRow: {
    width: '100%',
    alignItems: 'center',
    marginVertical: 10,
  },
  equalButton: {
    backgroundColor: '#ff4fa3',
    width: 190,
    height: 74,
    borderRadius: 40,
    justifyContent: 'center',
    alignItems: 'center',
  },
  equalText: {
    fontSize: 40,
    color: '#070707',
    fontWeight: '900',
    letterSpacing: 1,
  },
  historyContainer: {
    width: '70%',
    backgroundColor: '#fafffb',
    borderRadius: 18,
    padding: 12,
    marginTop: 18,
    maxHeight: 170,
  },
  historyTitle: {
    textAlign: 'center',
    fontSize: 16,
    color: '#060505',
    fontWeight: '700',
    marginBottom: 8,
  },
  historyScroll: { maxHeight: 140 },
  historyItemContainer: {
    backgroundColor: '#080808',
    borderRadius: 10,
    padding: 7,
    marginBottom: 6,
  },
  historyItemText: {
    textAlign: 'center',
    color: '#fdf9fb',
    fontSize: 15,
    fontWeight: '600',
  },
  noHistory: {
    textAlign: 'center',
    color: '#b36b87',
    fontStyle: 'italic',
  },
});

const darkStyles = StyleSheet.create({
  ...styles,
  container: { ...styles.container, backgroundColor: '#1a1a1a' },
  display: { ...styles.display, backgroundColor: '#2c2c2c' },
  expression: { ...styles.expression, color: '#fdd7e4' },
  result: { ...styles.result, color: '#ff8fb1' },
  button: { ...styles.button, backgroundColor: '#ff4fa3' },
  buttonText: { ...styles.buttonText, color: '#fff' },
  themeText: { ...styles.themeText, color: '#ff8fb1' },
  historyContainer: { ...styles.historyContainer, backgroundColor: '#2a2a2a' },
  historyItemContainer: { ...styles.historyItemContainer, backgroundColor: '#3a3a3a' },
  historyItemText: { ...styles.historyItemText, color: '#fff' },
});
