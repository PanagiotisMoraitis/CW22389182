import React from 'react';

function BusTable({ buses }) {
  return (
    <table border="1" cellPadding="8">
      <thead>
        <tr>
          <th>Bus ID</th>
          <th>Latitude</th>
          <th>Longitude</th>
          <th>Speed (km/h)</th>
          <th>Last Update</th>
        </tr>
      </thead>
      <tbody>
        {buses.map(bus => (
          <tr key={bus.id}>
            <td>{bus.id}</td>
            <td>{bus.lat}</td>
            <td>{bus.lng}</td>
            <td>{bus.speed}</td>
            <td>{bus.lastUpdate}</td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

export default BusTable;