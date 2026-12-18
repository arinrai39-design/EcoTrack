
import { StatusBar } from 'expo-status-bar';
import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
} from 'react-native';

export default function App() {
  return (
    <View style={styles.container}>
      <StatusBar style="dark" />

      <View style={styles.logoContainer}>
        <Text style={styles.logo}>🌱 EcoTrack</Text>
        <Text style={styles.tagline}>
          Make Every Action Count
        </Text>
      </View>

      <View style={styles.content}>
        <Text style={styles.heading}>
          A Cleaner Campus,{'\n'}A Greener Future.
        </Text>

        <Text style={styles.description}>
          Report waste, track cleanup activities
          and make your campus a better place
          with AI-powered waste management.
        </Text>

        <TouchableOpacity style={styles.button}>
          <Text style={styles.buttonText}>
            Get Started →
          </Text>
        </TouchableOpacity>

        <Text style={styles.footer}>
          Smart Waste Management Platform
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#F4F8F2',
    paddingHorizontal: 25,
    justifyContent: 'space-between',
    paddingTop: 90,
    paddingBottom: 40,
  },

  logoContainer: {
    alignItems: 'center',
  },

  logo: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#16834A',
  },

  tagline: {
    color: '#718477',
    fontSize: 13,
    marginTop: 8,
  },

  content: {
    alignItems: 'center',
  },

  heading: {
    fontSize: 32,
    fontWeight: 'bold',
    color: '#173D2A',
    textAlign: 'center',
    lineHeight: 42,
  },

  description: {
    fontSize: 15,
    color: '#68786C',
    textAlign: 'center',
    lineHeight: 24,
    marginTop: 20,
  },

  button: {
    backgroundColor: '#16834A',
    paddingVertical: 17,
    borderRadius: 14,
    width: '100%',
    alignItems: 'center',
    marginTop: 35,
  },

  buttonText: {
    color: '#FFFFFF',
    fontSize: 16,
    fontWeight: 'bold',
  },

  footer: {
    color: '#829087',
    fontSize: 12,
    marginTop: 30,
  },
});
